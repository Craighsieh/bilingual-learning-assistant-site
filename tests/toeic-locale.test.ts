import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudyAudio } from '../src/toeic/audio';
import { setSiteLocale } from '../src/locale';
import { PracticePage } from '../src/toeic/practice';
import { StudyData } from '../src/toeic/data';
import { openStudyStore } from '../src/toeic/store';
import { IDBFactory } from 'fake-indexeddb';
import type { StudyForm } from '../src/toeic/types';

beforeEach(() => {
  document.body.innerHTML = '<select data-site-locale></select><section id="audio"></section>';
  setSiteLocale('zh-TW');
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});
afterEach(() => { setSiteLocale('zh-TW'); vi.restoreAllMocks(); document.body.replaceChildren(); });

describe('TOEIC live interface language', () => {
  it('uses the latest language if it changes while the question set is still loading', async () => {
    const root = document.createElement('main'); document.body.append(root);
    let ready!:(value:unknown)=>void;
    const data = {catalog:()=>new Promise(r=>{ready=r}),form:async()=>({schemaVersion:1,id:'prac01',title:'練習 1',role:'practice',contentVersion:'v1',questions:[{id:'q',number:1,part:1,groupId:'g',text:'Question',choices:[{key:'A',text:'Answer'}],audio:'test.mp3',image:null,passage:null,documents:[],graphic:null}]}),asset:(s:string)=>s} as unknown as StudyData;
    const store = await openStudyStore(new IDBFactory());
    setSiteLocale('ja');
    const page = new PracticePage(root,data,store,new URL('/toeic/',location.href),new URLSearchParams('form=prac01'));
    const start=page.start(); setSiteLocale('ko'); ready({forms:[{id:'prac01'}]});
    try {
      await start; expect(root.textContent).toContain('이전 문제');
      expect(root.textContent).toContain('이 문제 그룹 다시 듣기');
      expect(root.querySelector('audio')?.getAttribute('aria-label')).toContain('듣기');
    } finally {page.dispose();store.close();}
  });
  it('changes audio controls and current status in place without loading or pausing audio', () => {
    const player = new StudyAudio(document.getElementById('audio')!);
    player.setSource('/media/test.mp3', 'Part 1');
    const audio = document.querySelector('audio')!;
    audio.currentTime = 12;
    audio.dispatchEvent(new Event('playing'));
    const loads = vi.mocked(audio.load).mock.calls.length;
    const pauses = vi.mocked(audio.pause).mock.calls.length;
    setSiteLocale('ja');
    expect(document.querySelector('audio')).toBe(audio);
    expect(audio.currentTime).toBe(12);
    expect(document.body.textContent).toContain('再生中');
    expect(audio.getAttribute('aria-label')).toContain('リスニング');
    setSiteLocale('ko');
    expect(document.body.textContent).toContain('재생 중');
    expect(audio.load).toHaveBeenCalledTimes(loads);
    expect(audio.pause).toHaveBeenCalledTimes(pauses);
    player.dispose();
  });
  it('keeps attempt, answers, focus, review flags and audio mounted when switching language', async () => {
    const root = document.createElement('main'); document.body.append(root);
    const form: StudyForm = {schemaVersion:1,id:'prac01',title:'練習 1',role:'practice',contentVersion:'v1',questions:[{id:'q',number:1,part:1,groupId:'g',text:'What is happening?',choices:[{key:'A',text:'A person is walking.'},{key:'B',text:'A door is open.'}],audio:'media/audio/a.mp3',image:null,passage:null,documents:[],graphic:null,sourceHash:'hash'}]};
    const data = {catalog:async()=>({forms:[{id:'prac01'}]}),form:async()=>form,asset:(s:string)=>s} as unknown as StudyData;
    const store = await openStudyStore(new IDBFactory());
    const save = vi.spyOn(store,'save');
    const page = new PracticePage(root,data,store,new URL('/toeic/',location.href),new URLSearchParams('form=prac01'));
    try {
      await page.start();
      (root.querySelector('#answer-1-A') as HTMLInputElement).click();
      await vi.waitFor(async()=>expect((await store.list())[0]?.answers).toEqual({q:'A'}));
      (root.querySelector('#flag-1') as HTMLButtonElement).click();
      await vi.waitFor(async()=>expect((await store.list())[0]?.flags).toEqual(['q']));
      const attempt = (await store.list())[0]!; const saves = save.mock.calls.length;
      const input = root.querySelector('#answer-1-A') as HTMLInputElement; input.focus();
      const audio = root.querySelector('audio')!; audio.currentTime = 7;
      const map = root.querySelector('details')!; map.open = true;
      setSiteLocale('ja');
      expect(root.textContent).toContain('前の問題');
      expect(root.querySelector('#answer-1-A')).toBe(input);
      expect(input.checked).toBe(true); expect(document.activeElement).toBe(input);
      expect(root.querySelector('audio')).toBe(audio); expect(audio.currentTime).toBe(7);
      expect(map.open).toBe(true); expect(save).toHaveBeenCalledTimes(saves);
      expect((await store.list())[0]).toEqual(attempt);
      expect(root.textContent).toContain('A person is walking.');
      setSiteLocale('ko'); expect(root.textContent).toContain('이전 문제');
      expect(save).toHaveBeenCalledTimes(saves);
    } finally { page.dispose(); store.close(); }
  });
});
