2026-12-22T23:36+08:00

# 《越境·寰宇》空軍官校禮儀示範晚會維護交接

以下為檢查當時的狀態。接手前先執行 `git status -sb`、`git log -1 --oneline`，重新確認遠端版本、公開頁面和外部表單。

## 本輪變更

晚會改至 **2027 年 3 月 19 日（五）18:00–22:00**，沿用空軍軍官學校、原 Google 表單，官方 IG 更新為 @rocafa_2027。首頁、票券、倒數、行事曆、活動文案及分享圖已同步。移除藝人區、公告卡片及相關宣傳，新增 [London Airlines](https://www.instagram.com/p/DhK-iPjEgwm/) 旗隊、樂隊雙圖，現有五篇航誌。舊海報保存在素材庫，發佈清單已排除。

## 接手順序

1. 網站提交 `c62ca23`（改期首發 `a2a49fd` 後更新行事曆 UID 與專案命名）已上線至新伺服器 `100.116.137.46`（`/srv/projects/rocafa_2027/`、`rocafa-origin` 容器）；GitHub 倉庫與伺服器目錄已遷移至 `rocafa_2027`，行事曆 UID 更新為 `rocafa-2027-ball@rocafa.edu.tw`。
2. 網域 `rocafa.2027.studioxuan.qzz.io` 尚未建立 DNS，暫維持 `rocafa.2026.studioxuan.qzz.io`。另 Cloudflare 邊緣仍快取了三個無參數舊回應（`ball-share-2027.jpg` 為 404 負快取，`artist-lineup.jpg` 與 `ball-share.jpg` 為舊 200），詳見[部署交接](部署交接.md)。
3. 參考[全站檢查](docs/全站檢查.md)，複核表單、接駁、報名截止與節目時間。表單仍含節日文案，需由主辦方核對，未送出測試資料。已下載舊行事曆的訪客需重新匯入並確認日期。
4. 開場後倒數會歸零，報名按鈕仍可使用。截止後的按鈕狀態與活動結束文案需另行決定。

## Suggested skills

交接時可使用 `handoff`，保留根目錄的 `HANDOFF.md` 作為專案入口。檢查版面、鍵盤操作與動態效果時可使用 `impeccable`。
