import { describe, expect, it } from 'vitest';
import { StudyError, blocksStudyEditing } from '../src/toeic/errors';
import { answerQuestion, createAttempt } from '../src/toeic/session';
import type { StudyForm } from '../src/toeic/types';
import { studyErrorText } from '../src/toeic/i18n';
import { setSiteLocale } from '../src/locale';

describe('language-independent study failures', () => {
  it('uses a localized safe message for unknown system failures', () => {
    for (const locale of ['zh-TW','ja','ko'] as const) {
      setSiteLocale(locale);
      expect(studyErrorText(new Error('INTERNAL diagnostic path'))).not.toContain('INTERNAL');
    }
    setSiteLocale('zh-TW');
  });
  it('fences editing by stable codes, never by translated or incidental words', () => {
    expect(blocksStudyEditing(new StudyError('editor-lost'))).toBe(true);
    expect(blocksStudyEditing(new StudyError('revision-conflict'))).toBe(true);
    expect(blocksStudyEditing(new StudyError('already-submitted'))).toBe(true);
    expect(blocksStudyEditing(new Error('更新 upload failed'))).toBe(false);
    expect(blocksStudyEditing(new StudyError('invalid-choice'))).toBe(false);
  });
  it('preserves a readable default message while exposing a stable public code', () => {
    const form = { id:'prac01',contentVersion:'v1',role:'practice',questions:[{id:'q',part:5,choices:[{key:'A'}]}] } as StudyForm;
    const attempt = createAttempt(form, null);
    try { answerQuestion(attempt, form, 'q', 'B'); throw new Error('Expected invalid choice'); }
    catch (error) { expect(error).toBeInstanceOf(StudyError); expect(error).toMatchObject({code:'invalid-choice',message:'選項無效。'}); }
  });
});
