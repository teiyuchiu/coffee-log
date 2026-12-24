# 咖啡紀錄本

個人咖啡紀錄：日曆、咖啡豆手沖／咖啡廳／濾掛清單、每次手沖測試的子卡片與參數差異。

**想自己架一份給自己用？** 請看 [INSTALL.md（安裝說明）](INSTALL.md)。每個人用自己的 Supabase 和 Vercel，資料互不相通。

- 前端：`public/index.html`（單一檔案，無建置步驟）
- 後端：`api/docs.js`（Vercel Serverless Function，通行碼保護，負責在網頁資料與資料表欄位之間轉換）
- 資料庫：Supabase（`coffees`、`brews`、`settings` 三張資料表）

## 資料表

| 資料表 | 內容 |
|---|---|
| `coffees` | 一支咖啡一列：名稱、類型、購買形式、購買日期、烘焙日、養豆天數、價格、重量、處理法、烘焙度、製造商、風味、備註、品種（可複選，以「、」連接）、產區、海拔、莊園、店家、網路資料、完豆日 |
| `brews` | 一次飲用／沖煮一列：日期、時段、熱冰、飲用方式、濾杯、手沖壺、磨豆機、粉重、水量、冰塊、粉水比、研磨度、水溫、沖煮方式、整體評價（星星）、酸甜苦分數、感官筆記（可與同日另一筆共用）；用 `coffee_id` 連到 `coffees` |
| `settings` | 預設工具清單、下拉選單的自訂選項 |

## 部署步驟

### 1. Supabase
1. 到 https://supabase.com 建立專案。
2. SQL Editor 貼上 `supabase/schema.sql` 並執行。（選用：再執行 `supabase/seed-mojo.sql` 放入範例資料）
3. Project Settings → API，複製 **Project URL** 和 **secret / service_role key**（機密，不要貼到任何公開的地方）。

### 2. Vercel
1. Vercel → Add New Project → 匯入這個 GitHub repo，Framework 選 **Other**。
2. Settings → Environment Variables 設定：

| 名稱 | 值 |
|---|---|
| `SUPABASE_URL` | Supabase 的 Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 的 secret / service_role key |
| `APP_PASSCODE` | 自己設一組通行碼 |

3. 重新部署後打開網址，輸入通行碼即可使用。通行碼會記在該瀏覽器，換裝置要再輸入一次。

## 修改

改完 `public/index.html` 或 `api/docs.js` 推上 GitHub，Vercel 會自動重新部署。
新增欄位時，要同時：在資料庫加欄位、在 `api/docs.js` 的對照表加一行、在 `public/index.html` 加輸入欄。
