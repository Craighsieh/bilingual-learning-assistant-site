# 步步工作室 OneStep Studio

步步工作室（OneStep Studio）網站，介紹 PrepStation 多益900衝刺、順口寫 BlendLex、DualCue、心動英語與開發中的 CraigQuant，並提供免費 TOEIC 練習與 5 題多益 900 陷阱快測。

## 本機啟動

使用 Node.js 22 與 pnpm：

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview
```

開啟 http://127.0.0.1:8080/ 。修改 TypeScript 或頁面文案後，重新執行建置再重新整理。

## 驗證

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm verify:toeic-content
```

建置會更新 `dist/` 及靜態頁面；測試也可能執行頁面 generator。請在這份獨立 checkout 執行並檢查差異。

## 可直接分享的作品入口

- 工作室首頁：`/`，手寫的 `index.html` 與 `onestep.css`（不由 generator 產生）。
- PrepStation 多益900衝刺：`/toeic900/`；5 題陷阱快測 `/toeic900/quiz/`；App Store 用的客服頁 `/toeic900/support/` 與隱私權政策 `/toeic900/privacy/`（繁中、英、日、韓四語同頁）。
- 順口寫 BlendLex：`/blendlex/`，Mac 與 iPhone 的中英混合語音輸入，目前開放搶先體驗名單。
- DualCue：`/dualcue/`，包含 Reader、FAQ、隱私與學習指南入口。
- 免費 TOEIC 練習：`/toeic/`，含 `/toeic/app/`、回饋 `/toeic/feedback/` 與隱私說明 `/toeic/privacy/`。
- CraigQuant：`/craigquant/`，介紹開發方向，維持「開發中」。
- 其他 App 的支援與隱私頁：`/wset/`、`/velvetdawn/`。

作品頁以產品自身識別與導覽為主；OneStep Studio 圖示與返回入口留在頁尾。工作室圖示為 `assets/studio/onestep-studio-icon.svg`（三階臺階，已定稿）。支援信箱統一為 onesteplearning.support@gmail.com。

## 網站功能

- 首頁、DualCue 作品介紹及獨立 Reader；原首頁 `#reader` 入口仍可使用。
- DualCue、TOEIC 練習等 generator 頁面有繁中、日文、韓文介面（新版手寫頁面目前只有繁中），自動依瀏覽器語言選擇，也可手動切換。僅手動語言偏好存入 localStorage。
- 免費 TOEIC 練習 1、模考 1／2，共 600 題；英文題目、音訊與繁中解析保持原樣。
- PrepStation 多益900衝刺 App 規劃提供兩套完整練習與 15 套模考；App 維持準備上架，網站免費題庫範圍不變。
- 本機續答、待複習、結果與免註冊題目回饋（經 Formspree 送給網站管理者）。切換介面語言不會重新開始練習或送出表單。
- App 下載狀態由 `config/toeic-app.json` 管理；確認真實的 App Store 連結前不顯示下載按鈕。
- CraigQuant 作品介紹（`/craigquant/`）：規劃整合 Freeman 與開源 QuantDinger 的跨市場研究流程，標示「開發中」，尚未對外開放。

保留原生 HTML／CSS／TypeScript 與 GitHub Pages `main:/` 發布結構；網站發布需要包含根目錄頁面與資源，不能只發布 `dist/`。推送到 `main` 即由 GitHub Pages 發布。

本機交接、驗收及審查收據存於已忽略的 `.local/`，不隨網站發布。
