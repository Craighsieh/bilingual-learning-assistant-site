# 步步工作室 OneStep Studio

步步工作室（OneStep Studio）網站，介紹 DualCue、Toeic 多益考前站與開發中的 CraigQuant，並提供免費 TOEIC 練習。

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

- DualCue：`/dualcue/`，包含 Reader、FAQ、隱私與學習指南入口。
- Toeic 多益考前站：`/toeic/app/`，連至 `/toeic/` 免費題庫、回饋與隱私說明。
- CraigQuant：`/craigquant/`，介紹開發方向，維持「開發中」。

作品頁以產品自身識別與導覽為主；OneStep Studio 圖示與返回入口留在頁尾。工作室首頁使用 `assets/studio/onestep-studio-icon.svg`（暫用三階臺階圖示，待定稿）。

## 網站功能

- 首頁、DualCue 作品介紹及獨立 Reader；原首頁 `#reader` 入口仍可使用。
- 繁中、日文、韓文介面，自動依瀏覽器語言選擇，也可手動切換。僅手動語言偏好存入 localStorage。
- 免費 TOEIC 練習 1、模考 1／2，共 600 題；英文題目、音訊與繁中解析保持原樣。
- Toeic App 介紹更新為規劃提供兩套完整練習與 15 套模考；App 維持準備上架，網站免費題庫範圍不變。
- 本機續答、待複習、結果與免註冊題目回饋。切換介面語言不會重新開始練習或送出表單。
- Toeic 多益考前站 App 仍為準備上架，下載狀態由既有設定管理。
- CraigQuant 作品介紹（`/craigquant/`）：規劃整合 Freeman 與開源 QuantDinger 的跨市場研究流程，標示「開發中」，尚未對外開放。

保留原生 HTML／CSS／TypeScript 與 GitHub Pages `main:/` 發布結構；網站發布需要包含根目錄頁面與資源，不能只發布 `dist/`。這份本機專案不會自動部署。

本機交接、驗收及審查收據存於已忽略的 `.local/`，不隨網站發布。
