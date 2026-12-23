2026-12-24T00:28+08:00

# 《越境·寰宇》空軍官校禮儀示範晚會維護交接

以下為檢查當時的狀態。接手前先執行 `git status -sb`、`git log -1 --oneline`，重新確認遠端版本、公開頁面和外部表單。

## 本輪變更

晚會改至 **2027 年 3 月 19 日（五）18:00–22:00**，沿用空軍軍官學校、原 Google 表單，官方 IG 更新為 @rocafa_2027。首頁、票券、倒數、行事曆、活動文案及分享圖已同步。所有品牌主視覺、頁首圖示、主題發布圖與分享圖均已透過 Nano Banana 原生改為 2027 年份並移除原本的網頁疊字覆蓋（`.event-mark`）；紀念票券已升級為 Nano Banana 方案 A 深藍星空燙金頭等艙登機證（`ticket-watermark.webp`），搭配香檳金逆光聚光燈、跨主副聯無縫 Blinn-Phong + Lambertian 物理光學反射（`color-dodge` 柔焦燙金箔漫反射光暈 + 表層受光暖光與背光微暗立體明暗；電腦版依全視窗滑鼠座標即時運算 3D 反射，手機版啟用 `DeviceOrientationEvent` 實體陀螺儀感測（Android 自動啟用；iOS 13+ 載入頁面自動彈出 `#sensor-modal` 提醒視窗並提供「授權開啟」按鈕））、金屬亮邊、3D 透視偏轉與 3D 撕票剝離（並依需求保留完整全站轉場與動畫、不受系統減少動態偏好影響）。已完成全站效能、SEO、安全與互動強化（`?v=20270319-opt`）：`header-logo.ico` 瘦身 89.5%（91 KB → 9.6 KB）、頁首改用 5.5 KB `header-logo.webp` 並補上 `apple-touch-icon.png`、航誌五圖轉為 960 px WebP（總減重 62%）、補齊 `Cormorant Garamond` 英數字型子集與 `Noto Serif TC` 零漏字重打包、`ajt-scene.js`（方案 B 電影大片版）改為捲動／閒置延遲載入、首屏改採置中「向下滑動探索」流光箭頭小動畫（移除「直接查看晚會資訊」連結，頁首與跳轉連結仍保留）、交通彈窗加入 Google 地圖連結並改用動態 Tab 焦點陷阱、實作四階段活動狀態切換（開放報名／報名截止／晚會進行中／圓滿結束），以及新增 `sitemap.xml` 與在 `cloudflare/worker.mjs` 補上嚴格 CSP、`/favicon.ico` 代理改寫與版本化資源 1 年 `immutable` 快取。移除藝人區、公告卡片及相關宣傳，新增 [Athens Airlines](https://www.instagram.com/p/DhStoEpy7Eh/)（與海軍官校交流合影，WebP 717×960，並同步重打包 `Noto Serif TC` 字型子集 `?v=20270319-athens`）與 [London Airlines](https://www.instagram.com/p/DhK-iPjEgwm/) 旗隊、樂隊雙圖，現有六篇航誌。專案文件集中至 `docs/`，非發佈素材與 2026 歷史檔已整理至 `assets/materials/source/` 與 `assets/archive/`，發佈白名單擴充為精確 25 檔（新增 `robots.txt` 與 `assets/materials/journal/athens-airlines.webp`），並完成全站細節二次升級（`?v=20270319-v2`：補齊斜體英文字型 `preload`、背景分頁暫停勇鷹尾焰與體感感測、`upside-down.mp4` 瘦身至 1.5 MB `faststart`、清理遺留 CSS 死碼、毛玻璃吸頂頁首與開場進度條／六幕星點導覽、航誌照片站內燈箱與頁碼指示器並隱藏重複原生橫向滾軸、London 膠囊分段切換、導覽列 ScrollSpy、強化章節分隔線展開動畫、晚會航程靠左對齊、FAQ 箭頭過渡與倒數分隔線）。

## 接手順序

1. 2027 新版已上線至新伺服器 `100.116.137.46`（`/srv/projects/rocafa_2027/`、`rocafa-origin` 容器）；GitHub 倉庫、伺服器目錄、Homepage 監控與正式網域均已遷移至 `rocafa_2027`／`rocafa.2027.studioxuan.qzz.io`，行事曆 UID 更新為 `rocafa-2027-ball@rocafa.edu.tw`。
2. Cloudflare Worker 已正式遷移至 **`rocafa-2027`**（`compatibility_date: 2026-12-23`，已啟用 Logs 與 Traces 觀測），僅掛載正式網域 `rocafa.2027.studioxuan.qzz.io`（附加含嚴格 CSP 在內的 6 項安全標頭、`/favicon.ico` 代理改寫與版本化資源 1 年 `immutable` 快取）；舊 Worker `rocafa-2026` 與舊網域 `rocafa.2026.studioxuan.qzz.io`（含 DNS 紀錄）均已完全移除，詳見[部署交接](docs/部署交接.md)。
3. 參考[全站檢查](docs/全站檢查.md)，複核表單、接駁、報名截止與節目時間。表單仍含節日文案，需由主辦方核對，未送出測試資料。已下載舊行事曆的訪客需重新匯入並確認日期。
4. `site.js` 已啟用四階段活動狀態切換，並設定報名截止時間為 **2027 年 2 月 14 日（日）21:00（`2027-02-14T21:00:00+08:00`）**，屆時將自動切換報名按鈕與說明文字，並於 3 月 19 日 18:00／22:00 自動轉為「晚會進行中」與「圓滿結束」。

## Suggested skills

交接時可使用 `handoff`，保留根目錄的 `HANDOFF.md` 作為專案入口。檢查版面、鍵盤操作與動態效果時可使用 `impeccable`。
