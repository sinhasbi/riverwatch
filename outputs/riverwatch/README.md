# RiverWatch 智慧河川監控平台

RiverWatch 整合臺灣河川水位、集水區雨量與測站警戒狀態。專案使用 Nuxt 3、Vue 3、TypeScript 與 Pinia。

| 畫面 | 功能 |
| --- | --- |
| 監測總覽 | 使用 Leaflet 查看測站。可依站名、河川或站號搜尋、依警戒狀態篩選，並用 ECharts 檢視所選測站的 6、24、48 小時水位與雨量趨勢。 |
| 歷史淹水 | 依事件日期在 OpenLayers 地圖查閱水利署歷史淹水調查的範圍和點位。 |

## 本機啟動

使用 Node.js 22 或 24，並在專案根目錄執行下列指令。

```sh
npm ci
npm run dev
```

預設開發網址為 `http://localhost:3000`。

兩張地圖預設從 OpenStreetMap 載入標準圖磚，無需 API 金鑰。地圖會標示資料來源。[OpenStreetMap 圖磚使用政策](https://operations.osmfoundation.org/policies/tiles/)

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
```

| 路徑 | 職責 |
| --- | --- |
| `app.vue`、`components/DashboardShell.vue` | 切換畫面並組合共用版面。`components/dashboard/` 管理側欄、頁首、資料來源標示與頁尾。 |
| `components/StationListPanel.vue`、`components/station/` | 組合測站清單、篩選欄與測站列。 |
| `components/MonitorMapPanel.vue`、`components/StationTrendsPanel.vue`、`components/MonitorSummary.vue` | 組合地圖、趨勢圖和摘要卡片。 |
| `components/*.client.vue`、`composables/client/` | 地圖與圖表在瀏覽器端掛載。各自的 composable 管理第三方函式庫的初始化、狀態同步及卸載清理。 |
| `composables/useLiveMonitor.ts`、`composables/useStationPagination.ts`、`composables/useStationTrends.ts` | 管理即時連線與手動更新、測站分頁及趨勢區間。 |
| `stores/monitor.ts` | 管理快照、連線狀態、搜尋、篩選與選取。總覽地圖、測站清單及圖表共享同一筆選取狀態。 |
| `shared/`、`utils/trendChartOptions.ts` | 共用資料型別、測站狀態規則和底圖網址，以及 ECharts 圖表設定。 |
| `server/utils/`、`server/api/`、`server/routes/` | `wraRows` 取得上游資料，`assembleSnapshot` 轉換測站與觀測值，`snapshot` 管理 HTTP 和 WebSocket 共用的快照與快取。 |
| `server/api/flood-history.get.ts`、`composables/client/useFloodHistory.ts`、`composables/client/useFloodMap.ts` | 快取官方 KML、解析事件日期與圖形，並在切換日期時更新地圖。 |

## API 與資料行為

- Nitro 抓取水位、站況與集水區雨量，依站號關聯資料，並將測站座標由 TWD97 TM2 轉成 WGS84。[即時水位](https://data.gov.tw/dataset/25768) · [測站站況](https://data.gov.tw/dataset/22227) · [集水區雨量](https://data.gov.tw/dataset/178989)
- 瀏覽器以 `GET /api/snapshot` 取得初始快照，手動重新整理也使用此端點。WebSocket 連線後，客戶端以 `snapshot` 訊息取得快照，並每 60 秒更新。斷線時以 HTTP 備援並嘗試重連。
- HTTP 和 WebSocket 共用進行中的請求，結果由 Pinia 更新，畫面從 store 讀取。上游中斷時優先保留最近成功的實測資料，標示暫存並保留原更新時間。若從未成功，使用 `source: 'demo'` 示範快照，畫面標示非實測。恢復後實測會完全取代示範，兩者的歷史紀錄不混用。只有雨量缺失時保留實測水位，不填入模擬雨量。
- 水位歷史在伺服器記憶體累積，最多保留 48 小時。重啟或切換執行個體後會重新累積。每站顯示自己的觀測時間，水位超過 3 小時或缺少警戒值時顯示「未判定」。雨量來源中斷時，趨勢面板顯示對應狀態。

## 歷史淹水資料

若 KML 下載或解析失敗，前端會標示並繪製虛構的示範區域，可按重試取得官方資料。

Nitro 透過 `GET /api/flood-history` 提供官方 KML，並快取一小時。瀏覽器從事件名稱讀取民國年月日並轉成西元日期。日期選單只列有完整日期的事件，以最新日期為預設。同日若有多筆事件，地圖會一併顯示。資料屬於不定期更新的大尺度調查，未列出的日期仍可能發生淹水。[水利署歷史淹水資料](https://data.gov.tw/dataset/25770)

## 驗證與部署

| 指令 | 用途 |
| --- | --- |
| `npm run typecheck` | 執行 Nuxt／Vue TypeScript 型別檢查。 |
| `npm run build` | 建置 Node.js 版本，輸出至 `.output/`。 |
| `npm start` | 啟動 Node.js 正式伺服器。 |
| `npm run build:sites` | 使用 Nitro Cloudflare preset 建置 Sites 版本，打包到 `dist/server/`。 |

### 即時資料驗收

使用 Docker Compose v2 重新建立服務，避免沿用上次執行的記憶體快取。建置時排除本機產物與資料目錄。健康檢查只讀首頁，實際資料由 smoke 服務另行驗證。

優先驗證 Vercel 版本。以下指令會建置 Nuxt 的 Vercel 輸出，啟動函式與靜態檔服務，網頁位於 http://127.0.0.1:3001 。示範及降級快照均無法通過即時驗收。

```sh
docker compose up -d --build --wait --force-recreate riverwatch-vercel
docker compose run --rm --build smoke-vercel
docker compose logs riverwatch-vercel
docker compose --profile vercel down
```

本機容器使用本機出口網路。部署後還需用 `npm run check:live -- https://實際部署網域` 驗證 Vercel 對外連線與 WebSocket。若要單獨驗證一般 Node.js 版本，可執行下列指令。

```sh
docker compose up -d --build --wait --force-recreate riverwatch
docker compose run --rm --build smoke
docker compose logs riverwatch
docker compose down
```

也可使用 Node.js 24 執行 `npm run build` 及 `npm start`，在另一個終端執行 `npm run check:live -- http://127.0.0.1:3000`。測試會同時讀取 HTTP 快照、WebSocket 和歷史淹水 KML。兩份快照須一致、有測站座標、最近三小時內至少一筆水位及可對應的雨量，KML 須含有日期與多邊形座標。上游中斷、暫存快照或缺少雨量時指令會以非零狀態結束。

驗證介面時，可在總覽搜尋並切換測站、切換 6／24／48 小時區間，再到歷史淹水頁切換日期，確認事件、圖形和地圖視角一起更新。

Node.js 部署若經過反向代理，需允許 `/ws` 的 HTTP Upgrade。

### Vercel

在 Vercel 匯入 Git 儲存庫，將 Root Directory 設為包含本專案 `package.json` 的目錄，並使用 Nuxt 框架預設。Vercel 會使用 Nitro 的 `vercel` preset 建置。

可在本機用相同的 preset 建置：

```sh
npm run build -- --preset vercel
```

Vercel 建置使用 Node.js 入口，把 `/ws` 的 WebSocket 握手交給 Nitro 的路由處理。請在 Vercel 專案啟用 Fluid Compute，尤其是使用預先建置產物部署時。部署後在瀏覽器開發者工具的 **Network → WS** 檢查 `/ws` 是否回傳 `101 Switching Protocols`，並在 **Messages** 確認送出 `snapshot` 後有收到快照。連線中斷時，瀏覽器會嘗試重連，並以 HTTP 備援每 60 秒更新。水位歷史仍在執行個體記憶體累積，可能受正式環境重啟及擴縮影響。
