import { readFile } from 'node:fs/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountFeedbackForm } from '../src/toeic/feedback';
import { setSiteLocale } from '../src/locale';

afterEach(()=>{setSiteLocale('zh-TW'); document.body.replaceChildren();});
async function mount(deliver: ReturnType<typeof vi.fn>) {
  document.body.innerHTML = new DOMParser().parseFromString(await readFile('toeic/feedback/index.html','utf8'),'text/html').body.innerHTML;
  const form = document.querySelector('form')!;
  mountFeedbackForm(form,new URLSearchParams('form=mock01&question=101'),deliver);
  const category = form.querySelector<HTMLSelectElement>('#feedback-category')!;
  const description = form.querySelector<HTMLTextAreaElement>('textarea')!;
  category.value='audio'; description.value='Original feedback 日本語 한국어';
  const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  return {form,category,description,submit,send:()=>form.dispatchEvent(new Event('submit',{cancelable:true}))};
}
describe('feedback language preserves delivery state',()=>{
  it('preserves ready, pending and successful states without extra posts or unlocking',async()=>{
    setSiteLocale('zh-TW');
    let resolve!:()=>void; const deliver = vi.fn(()=>new Promise<void>(r=>{resolve=r})); const x=await mount(deliver);
    x.description.focus(); setSiteLocale('ja');
    expect(x.submit.textContent).toBe('報告を送信');
    expect(document.activeElement).toBe(x.description); expect(x.description.value).toBe('Original feedback 日本語 한국어');
    expect(x.category.value).toBe('audio'); expect(deliver).not.toHaveBeenCalled();
    x.send(); setSiteLocale('ko'); x.send();
    expect(deliver).toHaveBeenCalledOnce(); expect(x.description.disabled).toBe(true);
    expect(x.form.querySelector('[role=status]')?.textContent).toContain('전송 중');
    const payload=deliver.mock.calls[0]![0]; expect(payload).toMatchObject({form:'模考 1（mock01）',question:'第 101 題',category:'聽力或逐字稿',message:'Original feedback 日本語 한국어'});
    resolve(); await vi.waitFor(()=>expect(x.submit.hidden).toBe(true));
    setSiteLocale('ja'); x.send(); expect(deliver).toHaveBeenCalledOnce();
    expect(x.description.disabled).toBe(true); expect(x.form.querySelector('[role=status]')?.textContent).toContain(payload.reference);
    expect(x.form.querySelector('[role=status]')?.textContent).toContain('送信しました');
    (x.form.querySelector('#feedback-another') as HTMLButtonElement).click();
    expect(x.description.value).toBe(''); expect(x.description.disabled).toBe(false); expect(x.submit.textContent).toBe('報告を送信');
  });
  it('keeps failed input and reference while changing the retry label',async()=>{
    const deliver=vi.fn().mockRejectedValue(new Error('offline')); const x=await mount(deliver);
    x.send(); await vi.waitFor(()=>expect(x.submit.disabled).toBe(false));
    const reference=deliver.mock.calls[0]![0].reference;
    setSiteLocale('ko'); expect(x.submit.textContent).toBe('전송 다시 시도');
    expect(x.form.querySelector('[role=alert]')?.textContent).toContain(reference);
    expect(x.description.value).toBe('Original feedback 日本語 한국어'); expect(deliver).toHaveBeenCalledOnce();
    x.send(); await vi.waitFor(()=>expect(deliver).toHaveBeenCalledTimes(2));
    expect(deliver.mock.calls[1]![0].reference).toBe(reference);
  });
});
