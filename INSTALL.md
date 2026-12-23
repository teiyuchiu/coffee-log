# 自己架一份咖啡紀錄本（安裝說明）

這份說明讓你用**自己的帳號**架一個咖啡紀錄本。資料存在**你自己的** Supabase 資料庫，不會跟別人的混在一起，作者也看不到你的紀錄。

- 需要的帳號（都有免費方案）：GitHub、Supabase、Vercel
- 需要的時間：約 20～30 分鐘
- 不需要會寫程式，照著做就好

---

## 先看這三條

1. **不要把 Supabase 的 secret / service_role 金鑰貼給任何人**，也不要貼到 GitHub、聊天、截圖。它等於資料庫的總鑰匙。
2. 金鑰只放在 Vercel 的 Environment Variables 裡（第 3 步）。
3. 網站網址是公開的，保護你資料的是**通行碼**，請設一組別人猜不到的。

---

## 第 1 步：複製一份程式到你的 GitHub

1. 登入 GitHub，打開 https://github.com/teiyuchiu/coffee-log
2. 右上角按 **Fork**，再按 **Create fork**。
3. 完成後，你的帳號底下會有一份 `coffee-log`，之後都用你自己的那一份。

## 第 2 步：建立 Supabase 資料庫

1. 到 https://supabase.com 註冊並登入，按 **New project**。
2. 專案名稱隨意（例如 coffee-log）；**Database Password** 設一組並自己記起來；地區選離你近的（台灣可選 Tokyo 或 Singapore）；方案選 **Free**。按 **Create new project**，等 1～2 分鐘建立完成。
3. 左邊選單點 **SQL Editor** → **New query**。
4. 回到你的 GitHub `coffee-log`，打開 `supabase/schema.sql`，按右上角的複製按鈕，全部貼到 SQL Editor，按 **Run**。
   - 看到 Success 就成功了。這個檔案**不含任何範例資料**，是一個乾淨的資料庫。
   - 這個檔案可以重複執行，不會弄壞資料，之後升級時還會用到。
5. 取得兩個值，先記在你自己的記事本（不要貼給別人）：
   - **Project URL**：在 Project Settings 的 API 相關頁面，格式像 `https://xxxx.supabase.co`
   - **secret key（service_role）**：同一區的 API Keys，新版叫 secret key；舊版是 Legacy API Keys 分頁裡的 `service_role`。**不要用 anon / publishable key。**

## 第 3 步：用 Vercel 上線

1. 到 https://vercel.com 用 GitHub 帳號登入，按 **Add New → Project**。
2. 找到你剛 fork 的 `coffee-log`，按 **Import**。
3. **Framework Preset** 選 **Other**，其他都不用改。
4. 展開 **Environment Variables**，加入三個（名稱要一模一樣，大小寫也要）：

| Name | Value |
|---|---|
| `SUPABASE_URL` | 第 2 步的 Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | 第 2 步的 secret / service_role key |
| `APP_PASSCODE` | 你自己設的通行碼（之後打開網站要輸入） |

5. 按 **Deploy**，等 1～2 分鐘。成功後會有一個網址，打開它，輸入通行碼就能用了。
6. 手機：用瀏覽器打開同一個網址，輸入一次通行碼，之後同一個瀏覽器會記住。可以選「加入主畫面」當成 App 用。

## 第 4 步：改成你自己的設定

打開網站右上角的 **設定**：
- **預設工具**：預設是作者的器材（HARIO V60、泰摩手沖壺、1zpresso ZP-6），請改成你的。
- **下拉選單選項**：所有下拉選單最下面都有「＋ 新增選項…」，也可以在這裡改名或刪除。
- **備份**：可以匯出整份資料。想換電腦或保險一點，定期匯出一份存起來。

---

## 之後怎麼更新

作者新增功能後：
1. 到你的 GitHub `coffee-log`，按 **Sync fork → Update branch**。
2. Vercel 會自動重新部署，約 1～2 分鐘。
3. 如果更新說明提到「資料庫有變動」，就回到 Supabase 的 SQL Editor，把最新的 `supabase/schema.sql` 再貼上、再 Run 一次（可以重複執行，不會動到你的資料）。

## 免費方案要知道的事

- **Supabase 免費專案閒置 1 週會被暫停。** 暫停後網站會顯示「連不上雲端資料庫」。到 Supabase 後台找到專案，按恢復（Restore）即可。平常每週打開用一次就不會遇到。
- 免費方案的資料庫容量是 500 MB，純文字的咖啡紀錄用很多年也用不完。
- Vercel 免費的 Hobby 方案限**個人、非商業**使用。
- 費用規定以 Supabase、Vercel 官網為準，可能會調整。

## 常見問題

| 畫面或訊息 | 原因與處理 |
|---|---|
| `APP_PASSCODE is not set` | 還沒設通行碼。Vercel → Settings → Environment Variables 加上 `APP_PASSCODE`，再到 Deployments 按 Redeploy。 |
| 「連不上雲端資料庫，暫時存在這個瀏覽器」 | 依序檢查：① 第 2 步的 SQL 有跑成功嗎 ② 三個環境變數的名稱和值有沒有打錯、有沒有多空格 ③ 改完環境變數後有沒有 Redeploy ④ Supabase 專案是不是被暫停了 |
| `permission denied for table ...` | 再把 `supabase/schema.sql` 完整貼上 Run 一次。 |
| 通行碼輸入後馬上又要求輸入 | 通行碼打錯了，重新輸入。 |
| 更新後某個欄位存不進去 | 去 Supabase 把最新的 `supabase/schema.sql` 再 Run 一次。 |

## 資料放在哪裡

- 你的紀錄放在**你自己的** Supabase 專案，只有你的 Vercel 網站用你的金鑰去讀寫。
- 這份程式碼本身（GitHub 上的 repo）不含任何人的紀錄或金鑰。
- 如果你把網址和通行碼給家人一起用，大家就是共用同一份資料。想要各自獨立，請各自照這份說明架一份。
