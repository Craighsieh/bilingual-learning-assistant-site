import { setStudyText, setStudyAttribute, studyText, studyFormTitle, studyErrorText, refreshStudyBindings } from './i18n.js';
import { StudyError, blocksStudyEditing } from './errors.js';
import { StudyAudio } from './audio.js';
import { acquireEditor } from './editor.js';
import { feedbackHref } from './feedback.js';
import { answerQuestion, confirmGroup, createAttempt, scopeQuestions, submitAttempt, toggleFlag } from './session.js';
import { action, element, formatTime, link, renderMaterial, renderQuestionGroup, renderResult } from './view.js';
/** Coordinates persistence and presentation; session rules stay in the pure engine. */
export class PracticePage {
    attempt;
    form;
    review = null;
    owner = crypto.randomUUID();
    editor = null;
    status = element('p', 'study-status');
    error = element('div', 'study-error');
    retrySave = action('重試保存', () => { void this.retryPending(); });
    progress = element('strong');
    time = element('span');
    navigator = element('div', 'question-navigator');
    material = element('div');
    questions = element('div');
    results = element('div');
    previous = action('上一題', () => this.navigate(-1));
    next = action('下一題', () => this.navigate(1));
    submit = action('交卷並看結果', () => this.confirmSubmit(), 'study-button primary');
    confirmDialog = element('dialog', 'submit-dialog');
    wrongOnly = element('input');
    audioHost = element('section', 'study-audio');
    audio = new StudyAudio(this.audioHost);
    visibleQuestions = element('p', 'study-note');
    lockNotice = element('p', 'lock-notice');
    heading = element('h1');
    root;
    pageRoot;
    data;
    store;
    params;
    readOnly = false;
    pending = null;
    operations = Promise.resolve();
    heartbeat = 0;
    lastClock = performance.now();
    active = !document.hidden;
    unflushedMs = 0;
    constructor(root, data, store, pageRoot, params) {
        this.root = root;
        this.data = data;
        this.store = store;
        this.pageRoot = pageRoot;
        this.params = params;
    }
    async start() {
        const catalog = await this.data.catalog();
        const id = this.params.get('form') ?? '';
        if (!catalog.forms.some((entry) => entry.id === id))
            throw new StudyError('form-unavailable');
        this.form = await this.data.form(id, catalog.contentVersion);
        const partParam = this.params.get('part');
        const part = partParam === null ? null : Number(partParam);
        if (part !== null && (!Number.isInteger(part) || part < 1 || part > 7))
            throw new StudyError('invalid-part');
        const attemptId = this.params.get('attempt');
        if (attemptId) {
            const existing = await this.store.get(attemptId);
            if (!existing)
                throw new StudyError('attempt-missing');
            scopeQuestions(existing, this.form);
            this.attempt = existing;
        }
        else
            this.attempt = createAttempt(this.form, part);
        if (this.attempt.status === 'draft') {
            this.editor = await acquireEditor(this.attempt.id, this.store);
            this.owner = this.editor.owner;
            this.readOnly = !this.editor.acquired;
            if (!this.readOnly && attemptId) {
                const fresh = await this.store.get(attemptId);
                if (!fresh)
                    throw new StudyError('attempt-cleared');
                scopeQuestions(fresh, this.form);
                this.attempt = fresh;
            }
            if (!this.readOnly && !attemptId)
                this.attempt = await this.store.save(this.attempt, this.owner);
        }
        if (this.attempt.status === 'submitted' || this.attempt.confirmedGroups.length)
            this.review = await this.data.review(this.form);
        const url = new URL(location.href);
        url.searchParams.set('form', this.form.id);
        url.searchParams.set('attempt', this.attempt.id);
        url.searchParams.delete('part');
        history.replaceState(null, '', url);
        this.mount();
        this.render();
        this.lastClock = performance.now();
        this.heartbeat = window.setInterval(() => { if (!document.hidden && !this.readOnly && this.attempt.status === 'draft')
            this.perform((value) => value, true); }, 10000);
        document.addEventListener('visibilitychange', this.visibilityChanged);
        window.addEventListener('pagehide', this.pageHidden);
        window.addEventListener('pageshow', this.pageShown);
    }
    mount() {
        this.status.setAttribute('role', 'status');
        this.status.id = 'save-status';
        this.error.setAttribute('role', 'alert');
        this.error.hidden = true;
        this.retrySave.hidden = true;
        this.heading.tabIndex = -1;
        const top = element('div', 'study-top');
        const title = element('div');
        title.append(element('p', 'eyebrow', 'FREE TOEIC PRACTICE'), this.heading);
        top.append(title, link('回免費題庫', this.pageRoot.href, 'study-button quiet'));
        const metrics = element('div', 'study-metrics');
        metrics.append(this.progress, this.time, this.status);
        const nav = element('details', 'question-map');
        nav.append(element('summary', '', '題號導覽 · 已答／待複習'), this.navigator);
        const columns = element('div', 'study-columns');
        columns.append(this.material, this.questions);
        const controls = element('div', 'study-bottom');
        controls.append(this.previous, this.next, this.submit);
        const filter = element('label', 'review-filter');
        this.wrongOnly.type = 'checkbox';
        this.wrongOnly.id = 'wrong-only';
        this.wrongOnly.addEventListener('change', () => { this.attempt = { ...this.attempt, currentIndex: 0 }; this.render(); });
        filter.append(this.wrongOnly, element('span', '', '只看錯題與未答題'));
        filter.id = 'review-filter';
        filter.hidden = true;
        this.lockNotice.hidden = true;
        this.lockNotice.setAttribute('role', 'status');
        const children = [top];
        if (!this.store.persistent)
            children.push(element('p', 'storage-warning', '本次進度無法保存：目前使用分頁記憶體，重新整理或關閉後會清除。'));
        children.push(metrics, this.lockNotice, this.error, this.retrySave, this.results, filter, nav, this.visibleQuestions, this.audioHost, columns, controls, this.confirmDialog);
        this.root.replaceChildren(...children);
        // Loading may outlive a language change while these controls are still detached.
        refreshStudyBindings(this.root);
    }
    scoped() { return scopeQuestions(this.attempt, this.form); }
    filtered() {
        const questions = this.scoped();
        return this.wrongOnly.checked && this.review && this.attempt.status === 'submitted'
            ? questions.filter((q) => this.attempt.answers[q.id] !== this.review.answers[q.id]?.answer) : questions;
    }
    render() {
        const focused = document.activeElement?.id;
        setStudyText(this.heading, () => `${studyFormTitle(this.form.id)}${this.attempt.scopePart ? ` · Part ${this.attempt.scopePart}` : studyText(' · 完整卷')}`);
        const scoped = this.scoped();
        const questions = this.filtered();
        this.attempt.currentIndex = Math.min(Math.max(this.attempt.currentIndex, 0), Math.max(0, questions.length - 1));
        const current = questions[this.attempt.currentIndex];
        const group = current ? questions.filter((q) => q.groupId === current.groupId) : [];
        const answered = scoped.filter((q) => !!this.attempt.answers[q.id]).length;
        setStudyText(this.progress, () => studyText('已答 {answered} / {total} 題', { answered, total: scoped.length }));
        setStudyText(this.time, () => studyText('練習用時 {time}', { time: formatTime(this.attempt.elapsedMs) }));
        setStudyText(this.status, this.attempt.status === 'submitted' ? '已交卷，結果已固定' : this.readOnly ? '目前為唯讀檢視' : this.store.persistent ? '已自動保存於此瀏覽器' : '僅保留在本次分頁');
        this.lockNotice.hidden = !this.readOnly;
        setStudyText(this.lockNotice, '這份作答由另一個分頁編輯，或本頁進度已過期。目前可檢視，請關閉另一分頁後重新載入。');
        this.navigator.replaceChildren();
        for (const q of questions) {
            const button = action(`${q.number}${this.attempt.flags.includes(q.id) ? ' ★' : ''}`, () => this.goTo(questions.indexOf(q)), 'question-dot');
            setStudyAttribute(button, 'aria-label', () => studyText('第 {number} 題', { number: q.number }) + studyText(this.attempt.answers[q.id] ? '，已作答' : '，未作答') + (this.attempt.flags.includes(q.id) ? studyText('，待複習') : ''));
            if (this.attempt.answers[q.id])
                button.classList.add('answered');
            if (current?.id === q.id)
                button.setAttribute('aria-current', 'step');
            this.navigator.append(button);
        }
        setStudyText(this.visibleQuestions, () => current ? studyText('Part {part} · 題組 {numbers}', { part: current.part, numbers: group.map(q => q.number).join('、') }) + (this.attempt.status === 'draft' ? studyText(this.attempt.role === 'mock' ? ' · 含繁中解題說明，交卷後可查看' : ' · 含繁中解題說明，確認答案後可查看') : '') : studyText('這次練習沒有錯題或未答題，做得很好。'));
        this.material.replaceChildren(...(current ? [renderMaterial(current, (asset) => this.data.asset(asset))] : []));
        const hasMaterial = !!current && !!(current.image || current.passage || current.documents.length || current.graphic);
        this.material.hidden = !hasMaterial;
        this.material.parentElement?.classList.toggle('single-column', !hasMaterial);
        this.questions.replaceChildren(renderQuestionGroup(group, this.attempt, this.review, this.readOnly, {
            answer: (id, choice) => this.perform((value) => answerQuestion(value, this.form, id, choice)),
            flag: (id) => this.perform((value) => toggleFlag(value, id)),
            feedbackHref: (question) => feedbackHref(this.pageRoot, this.form.id, question.number),
            confirm: (groupId) => this.perform(async (value) => {
                const next = confirmGroup(value, this.form, groupId);
                await this.ensureReview();
                return next;
            }),
        }));
        this.audio.setSource(current?.audio ? this.data.asset(current.audio) : null, () => studyText('Part {part} · 第 {numbers} 題聽力', { part: current?.part ?? '', numbers: group.map(q => q.number).join('、') }));
        const nextGroup = current && questions.find((q, index) => index > this.attempt.currentIndex && q.groupId !== current.groupId);
        this.audio.prefetchNext(nextGroup?.audio ? this.data.asset(nextGroup.audio) : null);
        this.previous.disabled = this.attempt.currentIndex === 0 || !current;
        this.next.disabled = this.attempt.currentIndex >= questions.length - 1 || !current;
        this.submit.hidden = this.attempt.status === 'submitted';
        this.submit.disabled = this.readOnly;
        document.getElementById('review-filter').hidden = this.attempt.status !== 'submitted';
        if (this.attempt.status === 'submitted' && this.review) {
            this.results.replaceChildren(renderResult(this.attempt, this.review, new URL('app/', this.pageRoot).href), link('再練一次', this.newAttemptURL(), 'study-button primary'));
        }
        if (focused)
            document.getElementById(focused)?.focus({ preventScroll: true });
    }
    newAttemptURL() {
        const url = new URL('practice/', this.pageRoot);
        url.searchParams.set('form', this.form.id);
        if (this.attempt.scopePart)
            url.searchParams.set('part', String(this.attempt.scopePart));
        return url.href;
    }
    async ensureReview() { if (!this.review)
        this.review = await this.data.review(this.form); }
    tick() {
        const now = performance.now();
        if (this.active && this.attempt.status === 'draft')
            this.unflushedMs += now - this.lastClock;
        this.lastClock = now;
    }
    perform(change, silent = false) {
        this.operations = this.operations.then(async () => {
            if (this.readOnly || this.attempt.status !== 'draft')
                return;
            let candidate = null;
            try {
                if (!(await this.store.acquire(this.attempt.id, this.owner)))
                    throw new StudyError('editor-lost');
                const changed = await change(this.attempt);
                this.tick();
                candidate = { ...changed, elapsedMs: changed.elapsedMs + this.unflushedMs };
                this.unflushedMs = 0;
                this.attempt = await this.store.save(candidate, this.owner);
                this.pending = null;
                this.error.hidden = true;
                this.retrySave.hidden = true;
                if (!silent || this.attempt.status === 'submitted')
                    this.render();
                else {
                    setStudyText(this.status, this.store.persistent ? '已自動保存於此瀏覽器' : '僅保留在本次分頁');
                    setStudyText(this.time, () => studyText('練習用時 {time}', { time: formatTime(this.attempt.elapsedMs) }));
                }
                if (this.attempt.status === 'submitted') {
                    this.audio.pause();
                    await this.editor?.release().catch(() => { });
                    this.editor = null;
                }
            }
            catch (error) {
                this.pending = candidate;
                // Preserve the user's unsaved selection visibly. A failed submit must still look like a draft.
                if (candidate)
                    this.attempt = { ...candidate, status: 'draft', submittedAt: null };
                if (candidate || blocksStudyEditing(error)) {
                    this.readOnly = true;
                    this.audio.pause();
                }
                this.render();
                setStudyText(this.error, () => studyErrorText(error) + (candidate ? studyText(' 本次變更尚未保存，已暫存在此分頁；請重試保存，或重新載入最新進度。') : ''));
                this.error.hidden = false;
                this.retrySave.hidden = !candidate || blocksStudyEditing(error);
            }
        });
    }
    async retryPending() {
        if (!this.pending)
            return;
        try {
            if (!(await this.store.acquire(this.attempt.id, this.owner)))
                throw new StudyError('editor-busy');
            this.attempt = await this.store.save(this.pending, this.owner);
            this.pending = null;
            this.readOnly = false;
            this.lastClock = performance.now();
            this.error.hidden = true;
            this.retrySave.hidden = true;
            this.render();
            if (this.attempt.status === 'submitted') {
                await this.editor?.release().catch(() => { });
                this.editor = null;
            }
        }
        catch (error) {
            setStudyText(this.error, () => studyErrorText(error));
        }
    }
    goTo(index) {
        if (this.attempt.status === 'submitted' || this.readOnly) {
            this.attempt = { ...this.attempt, currentIndex: index };
            this.render();
        }
        else
            this.perform((value) => ({ ...value, currentIndex: index }));
    }
    navigate(delta) { this.goTo(Math.min(Math.max(this.attempt.currentIndex + delta, 0), this.filtered().length - 1)); }
    confirmSubmit() {
        const remaining = this.scoped().filter((q) => !this.attempt.answers[q.id]).length;
        const title = element('h2', '', '交卷並查看解析？');
        title.id = 'submit-heading';
        this.confirmDialog.setAttribute('aria-labelledby', title.id);
        const body = element('p', '', () => remaining ? studyText('還有 {count} 題未作答，將列為未答題。交卷後答案固定，可另開新練習。', { count: remaining }) : studyText('交卷後答案固定，可查看完整結果與解析。'));
        this.confirmDialog.replaceChildren(title, body, action('繼續作答', () => this.confirmDialog.close()), action('確認交卷', () => {
            this.confirmDialog.close();
            this.perform(async (value) => { await this.ensureReview(); return submitAttempt(value); });
        }, 'study-button primary'));
        this.confirmDialog.showModal();
    }
    visibilityChanged = () => {
        this.tick();
        this.active = !document.hidden;
        if (document.hidden) {
            this.audio.pause();
            if (!this.readOnly)
                this.perform((value) => value, true);
        }
        else if (!this.readOnly && this.attempt.status === 'draft')
            this.perform((value) => value, true);
    };
    pageHidden = () => { this.audio.pause(); void this.operations.then(async () => { await this.editor?.release(); this.editor = null; }).catch(() => { }); };
    pageShown = (event) => {
        this.lastClock = performance.now();
        // A restored back/forward-cache document must acquire a fresh editor and fresh revision.
        if (event.persisted)
            location.reload();
    };
    dispose() {
        window.clearInterval(this.heartbeat);
        this.audio.dispose();
        document.removeEventListener('visibilitychange', this.visibilityChanged);
        window.removeEventListener('pagehide', this.pageHidden);
        window.removeEventListener('pageshow', this.pageShown);
        void this.editor?.release().catch(() => { });
    }
}
