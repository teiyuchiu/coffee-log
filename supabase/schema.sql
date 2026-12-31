-- 咖啡紀錄本：資料表
-- 在 Supabase 的 SQL Editor 貼上整段後按 Run。可重複執行，不會重複建立或覆蓋你已經改過的資料。

-- ============ 1. 咖啡（豆子／咖啡廳／濾掛／其他）============
create table if not exists public.coffees (
  id          text primary key,
  name        text not null,
  type        text not null default 'bean' check (type in ('bean','can','drip','other')),
  buy_form    text,      -- 購買形式
  buy_date    date,      -- 購買日期
  roast_date  date,      -- 烘焙日
  rest_days   numeric,   -- 養豆天數（日）
  price       numeric,   -- 價格（元）
  weight      numeric,   -- 重量（g）
  process     text,      -- 處理法
  roast       text,      -- 烘焙度
  maker       text,      -- 製造商（烘豆商／品牌）
  estate      text,      -- 莊園（生產者）
  flavor      text,      -- 風味
  note        text,      -- 備註
  variety     text,      -- 品種
  origin      text,      -- 產區
  altitude    text,      -- 海拔
  drink_way   text,      -- 飲用方式
  shop        text,      -- 店家
  refs        text,      -- 網路資料
  finished_date date,    -- 完豆日（有值＝已喝完）
  created_ms  bigint,
  updated_at  timestamptz not null default now()
);

-- ============ 2. 每次飲用／沖煮（子卡牌）============
create table if not exists public.brews (
  id          text primary key,
  coffee_id   text not null references public.coffees(id) on delete cascade,
  date        date not null,   -- 飲用日期
  slot        text,            -- 時段
  serve       text,            -- 熱／冰
  use_brew    boolean not null default true,  -- 是否記錄手沖參數
  dripper     text,            -- 濾杯
  kettle      text,            -- 手沖壺
  grinder     text,            -- 磨豆機
  coffee_g    numeric,         -- 粉重（g）
  water_g     numeric,         -- 水量（g）
  ice_g       numeric,         -- 冰塊（g）
  ratio       text,            -- 粉水比（手動填寫，留空則用自動計算）
  ratio_auto  text generated always as (
    case when coffee_g > 0 and coalesce(water_g,0) + coalesce(ice_g,0) > 0
      then '1:' || trim(trailing '.' from trim(trailing '0' from
             round((coalesce(water_g,0) + coalesce(ice_g,0)) / coffee_g, 1)::text))
    end) stored,             -- 粉水比（自動：（水＋冰）÷ 粉）
  grind       text,            -- 研磨度
  temp        text,            -- 水溫
  method      text,            -- 沖煮方式
  sensory     text,            -- 感官筆記
  sensory_from text,           -- 與哪一筆測試共用感官筆記（那一筆的 id）
  refs        text,            -- 網路資料
  drink_way   text,            -- 飲用方式（沒有記錄手沖參數時用）
  ord         bigint,
  updated_at  timestamptz not null default now()
);
create index if not exists brews_coffee_idx on public.brews (coffee_id, date);
create index if not exists brews_date_idx   on public.brews (date);

-- ============ 3. 設定（預設工具清單）============
create table if not exists public.settings (
  key         text primary key,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

-- ============ 3.5 升級：網路資料搬到 coffees（可重複執行）============
alter table public.coffees add column if not exists refs text;
alter table public.coffees add column if not exists estate text;
alter table public.brews add column if not exists sensory_from text;
alter table public.brews add column if not exists rating smallint check (rating between 1 and 5);
alter table public.brews add column if not exists sour   smallint check (sour   between 0 and 5);
alter table public.brews add column if not exists sweet  smallint check (sweet  between 0 and 5);
alter table public.brews add column if not exists bitter smallint check (bitter between 0 and 5);
alter table public.coffees add column if not exists finished_date date;
-- 咖啡廳：店家資訊共用（地圖連結／預覽、去過或想去、備註），店內每一款咖啡掛在 coffees.cafe_id
create table if not exists public.cafes (
  id         text primary key,
  name       text not null,
  visited    boolean not null default true,
  map_url    text,
  map_img    text,
  map_info   text,
  note       text,
  created_ms bigint,
  updated_at timestamptz not null default now()
);
alter table public.coffees add column if not exists cafe_id text;

-- 照片：欄位只存圖片網址；圖檔放在 Storage 的公開 bucket（檔名隨機）
alter table public.coffees add column if not exists photo text;
alter table public.coffees add column if not exists name_en text;
alter table public.coffees add column if not exists icon text;
insert into storage.buckets (id, name, public) values ('coffee-photos', 'coffee-photos', true) on conflict (id) do nothing;
update public.coffees c
   set refs = sub.r
  from (select coffee_id, string_agg(refs, E'\n') as r from public.brews
         where refs is not null and refs <> '' group by coffee_id) sub
 where c.id = sub.coffee_id and (c.refs is null or c.refs = '');

-- ============ 4. 欄位中文說明（在 Table Editor 看得到）============
comment on table public.coffees is '咖啡（豆子／咖啡廳／濾掛）';
comment on table public.brews   is '每次飲用／沖煮紀錄';
comment on column public.coffees.buy_form   is '購買形式';
comment on column public.coffees.buy_date   is '購買日期';
comment on column public.coffees.roast_date is '烘焙日';
comment on column public.coffees.rest_days  is '養豆天數（日）';
comment on column public.coffees.price      is '價格（元）';
comment on column public.coffees.weight     is '重量（g）';
comment on column public.coffees.process    is '處理法';
comment on column public.coffees.roast      is '烘焙度';
comment on column public.coffees.maker      is '製造商（烘豆商／品牌）';
comment on column public.coffees.estate     is '莊園（生產者）';
comment on column public.coffees.flavor     is '風味';
comment on column public.coffees.note       is '備註';
comment on column public.coffees.variety    is '品種';
comment on column public.coffees.origin     is '產區';
comment on column public.coffees.altitude   is '海拔';
comment on column public.coffees.drink_way  is '飲用方式';
comment on column public.coffees.shop       is '店家';
comment on column public.coffees.finished_date is '完豆日（有值＝已喝完）';
comment on column public.coffees.refs       is '網路資料';
comment on column public.brews.date         is '飲用日期';
comment on column public.brews.dripper      is '濾杯';
comment on column public.brews.kettle       is '手沖壺';
comment on column public.brews.grinder      is '磨豆機';
comment on column public.brews.coffee_g     is '粉重（g）';
comment on column public.brews.water_g      is '水量（g）';
comment on column public.brews.ice_g        is '冰塊（g）';
comment on column public.brews.ratio_auto   is '粉水比（自動計算）';
comment on column public.brews.grind        is '研磨度';
comment on column public.brews.temp         is '水溫';
comment on column public.brews.method       is '沖煮方式';
comment on column public.brews.sensory      is '感官筆記';
comment on column public.brews.rating is '整體評價（1～5 顆星，空白＝沒評）';
comment on column public.brews.sour   is '酸（0～5，空白＝沒評）';
comment on column public.brews.sweet  is '甜（0～5，空白＝沒評）';
comment on column public.brews.bitter is '苦（0～5，空白＝沒評）';
comment on column public.brews.sensory_from is '與哪一筆測試共用感官筆記（那一筆的 id）';
comment on column public.brews.refs         is '（舊）網路資料，已搬到 coffees.refs';

-- ============ 5. 安全：開啟 RLS 且不設任何 policy ============
-- 公開的 anon key 讀不到任何東西，只有伺服器（service role key）能存取。
alter table public.coffees  enable row level security;
alter table public.brews    enable row level security;
alter table public.settings enable row level security;
alter table public.cafes    enable row level security;

-- ============ 5b. 只讓伺服器用的 service_role 角色存取（新專案不會自動授權）============
grant usage on schema public to service_role;
grant select, insert, update, delete on public.coffees, public.brews, public.settings, public.cafes to service_role;

-- ============ 6. 若之前跑過舊版的 docs 表，把資料搬過來 ============
do $$
begin
  if to_regclass('public.docs') is not null then
    alter table public.docs enable row level security;

    insert into public.coffees (id, name, type, buy_form, buy_date, roast_date, rest_days, price, weight,
        process, roast, maker, flavor, note, variety, origin, altitude, drink_way, shop, created_ms)
    select data->>'id', coalesce(nullif(data->>'name',''), '(未命名)'), coalesce(nullif(data->>'type',''), 'bean'),
        nullif(data->>'buyForm',''), nullif(data->>'buyDate','')::date, nullif(data->>'roastDate','')::date,
        nullif(data->>'restDays','')::numeric, nullif(data->>'price','')::numeric, nullif(data->>'weight','')::numeric,
        nullif(data->>'process',''), nullif(data->>'roast',''), nullif(data->>'maker',''), nullif(data->>'flavor',''),
        nullif(data->>'note',''), nullif(data->>'variety',''), nullif(data->>'origin',''), nullif(data->>'altitude',''),
        nullif(data->>'drinkWay',''), nullif(data->>'shop',''), nullif(data->>'createdAt','')::bigint
    from public.docs
    where collection = 'coffeeItems' and data->>'id' is not null
    on conflict (id) do nothing;

    insert into public.brews (id, coffee_id, date, slot, serve, use_brew, dripper, kettle, grinder,
        coffee_g, water_g, ice_g, ratio, grind, temp, method, sensory, refs, drink_way, ord)
    select data->>'id', data->>'itemId', (data->>'date')::date,
        nullif(data->>'slot',''), nullif(data->>'serve',''), coalesce((data->>'useBrew')::boolean, true),
        nullif(data->>'dripper',''), nullif(data->>'kettle',''), nullif(data->>'grinder',''),
        nullif(data->>'coffeeG','')::numeric, nullif(data->>'waterG','')::numeric, nullif(data->>'iceG','')::numeric,
        nullif(data->>'ratio',''), nullif(data->>'grind',''), nullif(data->>'temp',''), nullif(data->>'method',''),
        nullif(data->>'sensory',''), nullif(data->>'refs',''), nullif(data->>'drinkWay',''), nullif(data->>'ord','')::bigint
    from public.docs
    where collection = 'coffeeLogs' and data->>'id' is not null
      and data->>'itemId' in (select id from public.coffees)
    on conflict (id) do nothing;

    insert into public.settings (key, data)
    select id, data from public.docs where collection = 'coffeeSettings'
    on conflict (key) do nothing;
  end if;
end $$;

-- 2026-12-30: 咖啡廳的購買形式改記在飲用紀錄
alter table public.brews add column if not exists buy_form text;

alter table public.cafes add column if not exists city text;
