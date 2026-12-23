# 越境·寰宇｜2027 空軍官校禮儀示範晚會

[正式網站](https://rocafa.2027.studioxuan.qzz.io/) · [主辦方 Instagram](https://www.instagram.com/rocafa_2027/) · [維護交接](HANDOFF.md)

> **發佈狀態**　2027 年新版已上線至正式網域 `https://rocafa.2027.studioxuan.qzz.io/`，已完成品牌圖示瘦身、航誌 WebP 轉檔、Cormorant Garamond 英文字型子集、首屏導覽與交通地圖連結、活動四階段狀態切換、`sitemap.xml` 與嚴格 CSP 安全標頭；詳細維運紀錄見[部署交接](docs/部署交接.md)。

## 網站內容

首頁列出的晚會時間為 2027 年 3 月 19 日（五） 18:00–22:00（臺灣時間），報名截止時間為 2027 年 2 月 14 日（日）21:00，地點為高雄岡山空軍軍官學校。17:00 開始入場，建議 17:00–17:45 抵達。演出時段和接駁班次仍待主辦方公告。

| 想查的資訊 | 直接前往 |
| --- | --- |
| 六篇活動貼文與影片 | [寰宇航誌](https://rocafa.2027.studioxuan.qzz.io/#journal) |
| 地點、交通、服裝與行事曆 | [晚會資訊](https://rocafa.2027.studioxuan.qzz.io/#info) |
| 入場、開場、演出與散場 | [晚會航程](https://rocafa.2027.studioxuan.qzz.io/#schedule) |
| 報名步驟與入場證件 | [報名流程](https://rocafa.2027.studioxuan.qzz.io/#protocol) · [入場須知](https://rocafa.2027.studioxuan.qzz.io/#faq) |

最新航誌 [Athens Airlines](https://www.instagram.com/p/DhStoEpy7Eh/) 記錄與海軍官校並肩合影的交流時刻；[London Airlines](https://www.instagram.com/p/DhK-iPjEgwm/) 則收錄嘉義國際管樂節的雨中演出，點選「旗隊」或「樂隊」即可切換照片。

## 本機預覽

在專案根目錄執行下列指令，按 Ctrl+C 可停止。兩個入口均為靜態頁面，無須建置。

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

- [活動首頁](http://127.0.0.1:8000/) 使用 `index.html` 與 `assets/`。內容和外部連結主要在 HTML，倒數、行事曆與交通彈窗在 `assets/js/site.js`。
- [勇鷹起飛展示](http://127.0.0.1:8000/ajt-takeoff/dist/) 使用獨立的樣式與腳本。修改展示頁不會更新首頁動畫。

## 維護文件

- [全站檢查](docs/全站檢查.md) 記錄實測範圍、風險和修正後的驗收方式。
- [技術手冊](docs/技術手冊.md) 說明開場時間軸、素材、內容更新與發佈步驟。
- [部署交接](docs/部署交接.md) 記錄公開版本、來源站參數與排查方式。伺服器已啟用 `rocafa-autopull.timer` 每 2 分鐘自動同步 `origin/main` 並依白名單部署公開檔案。
- [初版企劃](docs/archive/初版規格與審查報告.md) 與 [11 月設計審查](.impeccable/critique/2026-11-10T00-57-27Z__index-html.md) 保留歷史觀察。
- [專案授權](LICENSE) · [Noto Serif TC 授權](assets/fonts/notoseriftc-OFL.txt) · [Cormorant Garamond 授權](assets/fonts/cormorant-garamond-OFL.txt) · [Noto Sans TC 授權](assets/archive/fonts/notosanstc-OFL.txt)
