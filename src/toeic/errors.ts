/** Stable failure codes keep localization out of persistence and editing rules. */
export const studyErrorMessages = {
  "already-submitted": "這份作答已交卷，請開始新練習。",
  "editor-expired": "另一個分頁正在編輯，或編輯權已逾時。請重新載入。",
  "revision-conflict": "這份進度已更新，請重新載入後繼續。",
  "scope-mismatch": "進度版本或題目範圍不符。",
  "save-failed": "本機進度無法保存。請保留此頁並重試。",
  "storage-open": "儲存空間無法開啟",
  "empty-part": "這個 Part 沒有題目。",
  "content-version": "內容版本已更新，請開始新版練習。",
  "question-mismatch": "這份進度與題目不符。",
  "submitted-draft": "已交卷，請另開一次練習。",
  "invalid-choice": "選項無效。",
  "group-confirmed": "這個題組已確認，原作答已固定。",
  "mock-review": "模考卷交卷後才顯示解析。",
  "group-incomplete": "請先完成這個題組的全部題目。",
  "invalid-question": "題號無效。",
  "review-before-submit": "交卷後才計算結果。",
  "review-version": "解析版本不符。",
  "score-incomplete": "解析不完整，暫時無法計分。",
  "invalid-media": "媒體位置無效。",
  "load-failed": "題庫暫時無法載入，請檢查網路後重試。",
  "load-timeout": "載入逾時，已保留目前作答，請重試。",
  "catalog-format": "題庫目錄格式不符，請重新整理後再試。",
  "catalog-incomplete": "套卷目錄不完整。",
  "form-unavailable": "這份套卷目前未開放，請回免費題庫選擇其他套卷。",
  "form-version": "題庫版本已更新，請回題庫首頁重新開始。",
  "question-incomplete": "題目內容不完整。",
  "choice-format": "選項格式不符。",
  "duplicate-question": "題目 ID 重複。",
  "review-load-version": "解析版本不符，請重試或返回題庫首頁。",
  "review-incomplete": "解析不完整，已保留作答，請重試。",
  "invalid-part": "Part 無效，請回題庫首頁選擇。",
  "attempt-missing": "找不到這份本機進度。可能已清除，或使用了不同瀏覽器，請回題庫開始新練習。",
  "attempt-cleared": "這份本機進度已清除，請開始新練習。",
  "editor-lost": "另一個分頁已取得編輯權。請重新載入。",
  "editor-busy": "另一個分頁正在編輯，請重新載入。"
} as const;
export type StudyErrorCode = keyof typeof studyErrorMessages;

export class StudyError extends Error {
  constructor(readonly code: StudyErrorCode) { super(studyErrorMessages[code]); this.name = "StudyError"; }
}

const editingBlocks = new Set<StudyErrorCode>(["already-submitted", "editor-expired", "revision-conflict", "content-version", "submitted-draft", "mock-review", "review-before-submit", "form-version", "editor-lost", "editor-busy"]);
export function blocksStudyEditing(error: unknown): boolean { return error instanceof StudyError && editingBlocks.has(error.code); }
