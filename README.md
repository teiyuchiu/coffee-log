# 咖啡紀錄本

個人咖啡紀錄：日曆、咖啡豆手沖／咖啡聽／濾掛清單、每次手沖測試的子卡片與參數差異。

- 前端：`public/index.html`（單一檔案，無建置步驟）
- 後端：`api/docs.js`（Vercel Serverless Function，通行碼保護）
- 資料庫：Supabase（一張 `docs` 表）

## 部署步驟

### 1. Supabase
1. 到 https://supabase.com 建立專案。
2. SQL Editor 貼上 `supabase/schema.sql` 並執行。
3. Project Settings → API，複製 **Project URL** 和 **service_role key**（service_role 是機密，不要貼到任何公開的地方）。

### 2. Vercel
1. Vercel → Add New Project → 匯入這個 GitHub repo，Framework 選 **Other**，其他維持預設。
2. 在 Environment Variables 設定三個變數後再 Deploy：

| 名稱 | 值 |
|---|---|
| `SUPABASE_URL` | Supabase 的 Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 的 service_role key |
| `APP_PASSCODE` | 自己設一組通行碼 |

3. 打開部署後的網址，輸入通行碼即可使用。通行碼會記在該瀏覽器，換裝置要再輸入一次。

### 3. 匯入既有資料（選用）
設定 → 備份與匯入 → 把備份 JSON 貼進文字框 → 匯入。

## 修改

改完 `public/index.html` 或 `api/docs.js` 推上 GitHub，Vercel 會自動重新部署。
資料欄位都存成 JSON，新增欄位不需要改資料庫。
