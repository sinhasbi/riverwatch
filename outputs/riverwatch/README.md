# RiverWatch 智慧河川監控平台

RiverWatch 整合臺灣河川水位、集水區雨量與測站警戒狀態。專案使用 Nuxt 3、Vue 3、TypeScript 與 Pinia。

| 畫面 | 功能 |
| --- | --- |
| 監測總覽 | 使用 Leaflet 查看測站。可依站名、河川或站號搜尋、依警戒狀態篩選，並用 ECharts 檢視所選測站的 6、24、48 小時水位與雨量趨勢。 |
| 歷史淹水 | 依事件日期在 OpenLayers 地圖查閱水利署歷史淹水調查的範圍和點位。 |
| CCTV 影像 | 播放 HTTPS HLS 串流。支援瀏覽器原生 HLS 與 HLS.js，可輸入來源或播放測試影片。 |

## 本機啟動

使用 Node.js 22 或 24，並在專案根目錄執行下列指令。

```sh
npm ci
npm run dev
```

預設開發網址為 `http://localhost:3000`。如需設定預設串流，先將 `.env.example` 複製為 `.env`，再填入需要的值。

兩張地圖預設從 OpenStreetMap 載入標準圖磚，無需 API 金鑰。地圖會標示資料來源。[OpenStreetMap 圖磚使用政策](https://operations.osmfoundation.org/policies/tiles/)

## 環境變數

| 變數 | 設定方式與預設行為 |
| --- | --- |
| `NUXT_PUBLIC_CAMERA_URL` | 允許瀏覽器跨域存取的預設 HTTPS HLS 串流網址。留空時可在 CCTV 頁輸入串流網址或使用測試影片。 |

## 架構

```mermaid
flowchart LR
    WRA["水利署開放資料"] --> Snapshot["Nitro 快照服務"]
    Snapshot --> HTTP["GET /api/snapshot"]
    Snapshot --> WS["WebSocket /ws"]
    HTTP --> Live["useLiveMonitor"]
    WS --> Live
    Live --> Store["Pinia · useMonitor"]
    Store --> Maps["Leaflet 測站地圖"]
    Store --> List["測站清單與分頁"]
    Store --> Trends["測站趨勢與 ECharts"]
    Store --> Summary["監測摘要與連線狀態"]
    List -->|選取及篩選| Store
    Maps -->|選取測站| Store
    OSM["OpenStreetMap 圖磚"] --> Maps
    WRA --> Archive["GET /api/flood-history"]
    Archive --> History["依日期分組 · OpenLayers 歷史淹水地圖"]
    OSM --> History
    HLS["HLS 串流"] --> Player["CCTV 播放器"]
```

| 路徑 | 職責 |
| --- | --- |
| `app.vue`、`components/DashboardShell.vue` | 切換畫面並組合共用版面。`components/dashboard/` 管理側欄、頁首、資料來源標示與頁尾。 |
| `components/StationListPanel.vue`、`components/station/` | 組合測站清單、篩選欄與測站列。 |
| `components/MonitorMapPanel.vue`、`components/StationTrendsPanel.vue`、`components/MonitorSummary.vue` | 組合地圖、趨勢圖和摘要卡片。 |
| `components/*.client.vue`、`composables/client/` | 畫布與播放器在瀏覽器端掛載。各自的 composable 管理第三方函式庫的初始化、狀態同步及卸載清理。 |
| `composables/useLiveMonitor.ts`、`composables/useStationPagination.ts`、`composables/useStationTrends.ts` | 管理即時連線與手動更新、測站分頁及趨勢區間。 |
| `stores/monitor.ts` | 管理快照、連線狀態、搜尋、篩選與選取。總覽地圖、測站清單及圖表共享同一筆選取狀態。 |
| `shared/`、`utils/trendChartOptions.ts` | 共用資料型別、測站狀態規則、示範資料和底圖網址，以及 ECharts 圖表設定。 |
| `server/utils/snapshot.ts`、`server/api/`、`server/routes/` | 整理水利署資料及維護快取，供 HTTP 與 WebSocket 共用。 |
| `server/api/flood-history.get.ts`、`composables/client/useFloodHistory.ts`、`composables/client/useFloodMap.ts` | 快取官方 KML、解析事件日期與圖形，並在切換日期時更新地圖。 |

## API 與資料行為

- Nitro 抓取水位、站況與集水區雨量，依站號關聯資料，並將測站座標由 TWD97 TM2 轉成 WGS84。[即時水位](https://data.gov.tw/dataset/25768) · [測站站況](https://data.gov.tw/dataset/22227) · [集水區雨量](https://data.gov.tw/dataset/178989)
- 瀏覽器以 `GET /api/snapshot` 取得初始快照，手動重新整理也使用此端點。WebSocket 連線後，客戶端以 `snapshot` 訊息取得快照，並每 60 秒更新。斷線時以 HTTP 備援並嘗試重連。
- 上游水位來源中斷時，伺服器優先回傳最近一份官方快照並標示「上游中斷 · 暫存資料」。尚無官方快照時會回傳示範資料。
- 水位歷史在伺服器記憶體累積，最多保留 48 小時。重啟或切換執行個體後會重新累積。每站顯示自己的觀測時間，水位超過 3 小時或缺少警戒值時顯示「未判定」。雨量來源中斷時，趨勢面板顯示對應狀態。

## 歷史淹水資料

Nitro 透過 `GET /api/flood-history` 提供官方 KML，並快取一小時。瀏覽器從事件名稱讀取民國年月日並轉成西元日期。日期選單只列有完整日期的事件，以最新日期為預設。同日若有多筆事件，地圖會一併顯示。資料屬於不定期更新的大尺度調查，未列出的日期仍可能發生淹水。[水利署歷史淹水資料](https://data.gov.tw/dataset/25770)

## 驗證與部署

| 指令 | 用途 |
| --- | --- |
| `npm run typecheck` | 執行 Nuxt／Vue TypeScript 型別檢查。 |
| `npm run build` | 建置 Node.js 版本，輸出至 `.output/`。 |
| `npm start` | 啟動 Node.js 正式伺服器。 |
| `npm run build:sites` | 使用 Nitro Cloudflare preset 建置 Sites 版本，打包到 `dist/server/`。 |

目前未設定自動化測試指令。驗證介面時，可在總覽搜尋並切換測站、切換 6／24／48 小時區間，再到歷史淹水頁切換日期，確認事件、圖形和地圖視角一起更新。也可到 CCTV 頁播放與停止串流。另可透過瀏覽器開發工具確認 `/api/snapshot`、`/ws` 以及 WebSocket 斷線時的 HTTP 備援。

正式環境可設定與 `.env.example` 同名的環境變數。若部署在 Sites，請在 Sites 環境變數設定；Node.js 部署若經過反向代理，需允許 `/ws` 的 HTTP Upgrade。

### GitHub Actions 與 Vercel

每次 push 和 pull request 都會在 Docker 內執行 `npm ci`、型別檢查、存在時執行測試，以及使用 Nitro Vercel preset 建置。只有 `main` 的檢查通過後，GitHub Actions 才會把同一份建置產物部署到 Vercel 正式環境。Vercel 的 Git 自動部署已在 `vercel.json` 停用，部署由 GitHub Actions 控制。

```sh
docker buildx build --target vercel-output --output type=local,dest=.vercel .
```

首次部署需在 Vercel 建立專案，並於 GitHub 儲存庫的 **Settings → Secrets and variables → Actions** 新增 `VERCEL_TOKEN`、`VERCEL_ORG_ID` 和 `VERCEL_PROJECT_ID`。其中 `VERCEL_ORG_ID` 是 Vercel 專案所屬的帳號或團隊 ID。若要指定預設 CCTV 串流，可在 Vercel 的 Production 環境設定 `NUXT_PUBLIC_CAMERA_URL`。設定完成後，可在 **Actions → Docker CI and Vercel deployment** 手動執行 `main`，部署網址會顯示在執行摘要。

如需在合併前強制通過檢查，可在 GitHub 為 `main` 設定分支規則，並將 `Docker CI` 設為必要狀態檢查。

Vercel 版以 HTTP API 提供資料。此專案目前使用的 Nitro Vercel preset 未接上 WebSocket 升級，瀏覽器會透過 HTTP 備援每 60 秒更新。水位歷史仍在執行個體記憶體累積，可能受正式環境重啟及擴縮影響。
