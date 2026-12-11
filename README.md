# 2026 清邁獨旅

一人自由行的行程網站，12/23（三）到 12/31（四）。純前端，建置後是靜態檔，放到 GitHub Pages。

時區是 `Asia/Bangkok`。去程 AirAsia 台北 18:55 到清邁 22:00，回程 12/31 清邁 01:40 到台北 06:15。住杜昂塔灣酒店（132 Loy Kroh Rd，夜市區）。12/28–12/30 的 08:00–17:00 是鎖定的遠端上班。

## 在本機看

```bash
npm install
npm run dev
```

瀏覽器開 [http://localhost:5173](http://localhost:5173)。桌面上也是置中的約 430px 直欄，底下是分頁列。正式建置的網址前綴是 `/trip-2026-chiangmai/`。

```bash
npm test
npm run build
npm run preview
```

有網路時可以重抓道路線形：`npm run routes`。沒有線形的長路段，地圖用直線，並附 Google 地圖連結。

## 資料放哪

- `src/data/trip.json`：每天、地點、行程、費用、必買清單、匯率、假設。
- `src/data/catalog.json`：米其林、購物、備選地點，以及查不到座標的待查清單。地圖圖層讀這份。
- `src/data/routes.json`：Grab 與一日團的道路線形。2026-12-10 向公開 OSRM 取的簡化路線，沒有金鑰。
- `scripts/sources/michelin-restaurants-2027.csv`：米其林與購物點的原始表。`python3 scripts/build-trip.py` 會把它和腳本裡已核過的座標寫回上面的 JSON。

畫面只讀 JSON。改行程、交通或費用時，改 JSON，不必改元件。

瀏覽器若已經存了草稿，重新整理仍會看到舊的。用下方工具選單的「還原預設行程」，才會改讀資料檔。

## 怎麼改行程

1. 打開 `src/data/trip.json`。
2. 行程在 `activities`。每筆有固定 `id`、`date`、`start`、`durationMin`、`category`（`attraction` 景點、`food` 餐飲、`lodging` 住宿、`transport` 交通、`other` 上班或按摩）、`name`、`placeId`、`cost`、`notes`、`locked`。
3. 新地點加進 `places`。有經緯度才會出現在地圖上。沒有把握就讓 `lat` / `lng` 留空，不要填猜的數字。
4. 米其林、備選、購物改 `src/data/catalog.json`。`level` 用 `star`、`bib`、`selected`、`selected-2026`。
5. 長途路段若要道路線形，執行 `npm run routes`。
6. 費用用泰銖 `THB`，一日團列表價若本來是新台幣就寫 `TWD`。沒查到的金額留 `null`，`status` 用 `unconfirmed`。不要補一個看起來合理的數字。
7. 匯率在 `rates`。改了數字會在畫面上變成手動，記得改 `asOf`。

鎖定的上班時段在畫面上不能拖。12/23 去程與 12/31 回程的起飛時段也鎖著。

工具選單可以復原、匯出／匯入 JSON、匯出 ICS。ICS 用每段自己的時區（清邁 `Asia/Bangkok`、台北 `Asia/Taipei`）。草稿存在這個瀏覽器的 localStorage。

## 頁面

- 行程：全程大地圖與每日地圖、週曆與單日時間軸。日期都帶星期，例如 12/24（四）。
- 費用：先把同一幣別加總，換成新台幣，再取整。匯率可改，並標日期。
- 必買：可勾選，數量與備註可改。價格是分享文的約略數字，畫面上當未核價。有核對過的商品照片在 `src/data/shopping-photos.json`，只放連結，不把別人的圖存進這個 repo。
- 地點：米其林、備選、購物，以及待查座標。
- 大表：`src/data/big-table.json`。前 200 筆是 AI 彙整，其後是核對後才補上的列。搜尋、分類、風險、排序都在頁面上。貼文數、愛心、留言是 AI 彙整估計，頁面有標明，不是即時統計。後補的列把熱度留空。

地圖用 Leaflet。淺色是 OpenStreetMap 灰階。暗色用 Esri World Dark Gray Base（CARTO dark_all 現在會要求金鑰，所以不用）。都沒有把金鑰寫進程式。暗色可以跟著系統，選過之後記在這個瀏覽器。點標記可看名稱、地址、營業時間、備註、大表格可信度，以及 Google 地圖外部連結。飯店淺色是黑色方塊，暗色改成淺色方塊。1／3／5 公里圈可以各自開關。米其林一星、必比登、Selected 用不同圖示。大表格只有名稱對得上、而且本來就有座標的點才畫上去。

## GitHub Pages

推上 `main` 之後，Actions 會建置並部署。若 Pages 還沒開，到這個 repo 的 Settings → Pages，Source 選 GitHub Actions。

網站：`https://mingmingcapital-gif.github.io/trip-2026-chiangmai/`

## 待查座標

下面這些沒有可靠座標，地圖不標。查過 Nominatim、Photon 或 Overpass，對不上店名、命中別的城市或別的分店，就不採用。

- Jaan Joor｜78/1 Chotana Rd｜找不到可靠座標
- Baan Nam Ngiew Wieng Kao｜99/4 Mu 5, Nong Pa Khrang｜找不到可靠座標
- Laab Ton Yang｜San Phi Suea 分店（地址未核）｜查到的是另一分店，不採用
- NAVAN NAVAN｜Mae Rim｜找不到可靠座標
- Nam Ngiao Yong｜Siri Wattana Market｜找不到可靠座標
- Guay Tiew Pet Tun Saraphi｜Saraphi｜找不到可靠座標
- Rong Cheng｜51 Tha Sala｜找不到可靠座標
- Tha Kham｜Mae Hia｜找不到可靠座標
- Pari-｜17 Sirimangkalajarn Rd Soi 9｜找不到可靠座標
- Withee Laab Charoen Muang｜94-120 Charoen Muang Rd, Wat Ket｜找不到可靠座標
- Maadae Slow Fish｜86-88 Thapae Rd｜地點搬遷，不釘
- Baan Landai Fine Thai Cuisine｜252/13 Prapokklao Rd（古城總店）｜總店座標未核到
- Aquila｜地址未核｜找不到
- Aunt Aoy Kitchen｜地址未核｜找不到
- We-La-Dee｜地址未核｜找不到
- Let’s Relax Spa Nimman Soi 3｜尼曼 3 巷｜沒有對上這間。另一個 Loy Kroh 的點不採用
- Tong Tem Toh｜尼曼｜沒有店名相符的點
- The Continental Bar｜尼曼巷內｜沒有店名相符的點
- Calm Massage & Spa（Suriwong）｜Suriwong｜其他 Calm 點位置不符，不採用
- MaHoRee City of Music｜Prapokklao｜查到的是城市名稱
- Tha Phae East｜塔佩路巷內｜查詢命中外府，不採用
- Khao Soi Mae Manee｜24 Chotana Rd｜命中的是泛稱，不是這間
- Cheevit Cheeva｜6 Siri Mangkalajarn Rd Lane 7｜命中點在東邊，與地址不符
- CHARLIE THAI TEA 的 13 巷外帶店仍無座標。尼曼 9 巷 KAME KAFE 已用 2026-12-11 的地圖座標標上。
- Warm Up Cafe｜40 Nimman Rd｜無結果
- Akha Ama La Fattoria｜175 Rachadamnoen Rd｜有同品牌另一筆但沒有帶回座標，不猜
- CMU Night Market｜Soi Suthep｜無結果
- San Kamphaeng Hot Springs｜Mae On｜無結果
- Chiang Mai Elephant Sanctuary｜136/8 Ratchapakhinai Rd｜命中的點在市北，不是這條古城地址
- Grandma's Home Cooking School｜172/7 Saraphi｜命中點在別府，不採用
- Phoenix Adventure Park｜147 Moo 6 Mae Raem｜店名不符，不採用
- Ang Ka 雲霧森林木棧道｜茵他儂山頂｜沒有單獨的點。行程標在國王皇后雙塔
- Elephant Nature Park 市區辦公室｜1 Ratchamanka Rd｜只查到 Mae Taeng 園區

## 假設

- 餐費、按摩、Grab 沒有查到價格，不估算。
- 白廟 200 泰銖、黑屋 80 泰銖是行程頁引述，狀態是已查價，出發前再確認。藍廟依行程頁為免費。
- 大象自然公園午後場 2,500 泰銖是官網標價，尚未預約。
- 清萊團 1,007 元、茵他儂團 1,287 元是 2026-11-25 KKday 列表頁的每人起價，尚未下訂。
- Punspace 日票約 289 泰銖來自 Time Out，官網價目沒讀到，狀態是待確認。
- 飯店與機票已訂，金額不寫在這頁。
- 匯率是 2026-12-09 的公開中價：1 泰銖 = 0.973579 新台幣。

公開內容不放人名、票上姓名、座位、電話、Email、證件編號或訂位代號。不要提交 `.env` 或金鑰。
