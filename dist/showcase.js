/** Panels stay mounted: locale updates only replace leaf copy, never selection or focus. */
export function mountShowcase(root) {
    const tabs = [...root.querySelectorAll('[data-product-tab]')];
    const panels = [...root.querySelectorAll('[data-product-panel]')];
    const abort = new AbortController();
    let active = 0;
    let initialized = false;
    function select(index, focus) {
        const changed = initialized && active !== index;
        active = index;
        tabs.forEach((tab, position) => {
            const selected = position === index;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            const panel = panels[position];
            if (panel) {
                panel.hidden = !selected;
                panel.inert = !selected;
                panel.setAttribute('aria-hidden', String(!selected));
                panel.classList.toggle('is-entering', selected && changed);
            }
        });
        initialized = true;
        if (focus)
            tabs[index]?.focus();
    }
    root.classList.add('showcase-ready');
    tabs.forEach((tab, index) => {
        tab.setAttribute('role', 'tab');
        tab.addEventListener('click', () => select(index, false), { signal: abort.signal });
        tab.addEventListener('keydown', event => {
            const next = event.key === 'ArrowRight' ? (active + 1) % tabs.length
                : event.key === 'ArrowLeft' ? (active - 1 + tabs.length) % tabs.length
                    : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
            if (next === null)
                return;
            event.preventDefault();
            select(next, true);
        }, { signal: abort.signal });
    });
    root.querySelector('[data-product-tabs]')?.setAttribute('role', 'tablist');
    panels.forEach(panel => {
        panel.setAttribute('role', 'tabpanel');
        panel.tabIndex = 0;
        panel.addEventListener('animationend', event => {
            if (event.target === panel)
                panel.classList.remove('is-entering');
        }, { signal: abort.signal });
    });
    select(0, false);
    const stopEffects = mountStageEffects(root, abort.signal);
    return { destroy: () => { abort.abort(); stopEffects(); } };
}
/** A decorative canvas is active only on fine-pointer desktops that allow motion. */
function mountStageEffects(root, signal) {
    const canvas = root.querySelector('[data-stage-canvas]');
    const stage = root.querySelector('.showcase-stage');
    if (!canvas || !stage || typeof window.matchMedia !== 'function')
        return () => { };
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 761px) and (pointer: fine)');
    let frame = 0;
    let context = null;
    let width = 0;
    let height = 0;
    let pointerX = .5;
    let pointerY = .4;
    let currentX = .5;
    let currentY = .4;
    const stars = Array.from({ length: 22 }, (_, i) => ({ x: ((i * 37 + 13) % 97) / 100, y: ((i * 23 + 7) % 67) / 100, radius: i % 3 === 0 ? 2 : 1 }));
    const resize = () => {
        width = stage.clientWidth;
        height = stage.clientHeight;
        const density = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * density);
        canvas.height = Math.round(height * density);
        context?.setTransform(density, 0, 0, density, 0, 0);
    };
    const draw = (time) => {
        if (!context)
            return;
        currentX += (pointerX - currentX) * .045;
        currentY += (pointerY - currentY) * .045;
        context.clearRect(0, 0, width, height);
        for (const [i, star] of stars.entries()) {
            const x = star.x * width + (currentX - .5) * (12 + i % 4 * 8);
            const y = star.y * height + (currentY - .5) * 26;
            context.globalAlpha = .25 + (Math.sin(time / 1600 + i) + 1) * .22;
            context.fillStyle = i % 3 === 0 ? '#f8db99' : '#b8f5e1';
            context.beginPath();
            context.arc(x, y, star.radius, 0, Math.PI * 2);
            context.fill();
        }
        context.globalAlpha = 1;
        frame = window.requestAnimationFrame(draw);
    };
    const update = () => {
        window.cancelAnimationFrame(frame);
        frame = 0;
        const enabled = !motion.matches && desktop.matches && !document.hidden;
        canvas.hidden = !enabled;
        root.classList.toggle('showcase-motion', enabled);
        if (enabled) {
            context ??= canvas.getContext('2d');
            if (context) {
                resize();
                frame = window.requestAnimationFrame(draw);
            }
        }
    };
    stage.addEventListener('pointermove', event => {
        const bounds = stage.getBoundingClientRect();
        pointerX = (event.clientX - bounds.left) / bounds.width;
        pointerY = (event.clientY - bounds.top) / bounds.height;
    }, { signal, passive: true });
    stage.addEventListener('pointerleave', () => { pointerX = .5; pointerY = .4; }, { signal });
    window.addEventListener('resize', resize, { signal, passive: true });
    document.addEventListener('visibilitychange', update, { signal });
    motion.addEventListener('change', update, { signal });
    desktop.addEventListener('change', update, { signal });
    update();
    return () => { window.cancelAnimationFrame(frame); root.classList.remove('showcase-motion'); };
}
