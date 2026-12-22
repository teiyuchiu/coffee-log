-- 選用：放入 MOJO 魔蘋果淺焙配方（1 支豆子、5 筆測試）。需先執行 schema.sql。可重複執行。
insert into public.coffees (id, name, type, roast_date, price, weight, roast, flavor, note, drink_way, created_ms)
values ('mojo-apple', 'MOJO 魔蘋果淺焙配方', 'bean', '2026-12-02', 600, 225, '淺焙',
        '蘋果、檸檬、葡萄柚、野薑花', '酸度 75（不知道是依據什麼）', '手沖', 1)
on conflict (id) do nothing;

insert into public.brews (id, coffee_id, date, slot, serve, use_brew, dripper, kettle, grinder,
                          coffee_g, water_g, ice_g, ratio, grind, temp, method, sensory, ord)
values
 ('mojo-1', 'mojo-apple', '2026-12-11', null, null, true, 'HARIO V60 NEO01', '泰摩手沖壺', '1zpresso ZP-6',
  null, null, null, null, '4.5', null, '四段式沖煮（40-120-190-300）',
  '冷掉之後，期望的明亮風味比較有出來。', 1),
 ('mojo-2', 'mojo-apple', '2026-12-11', '下午', null, true, 'HARIO V60 NEO01', '泰摩手沖壺', '1zpresso ZP-6',
  null, null, null, null, '4.8', null, '四段式沖煮（40-120-190-300）',
  '下午沖給強喝。本來想說磨細一點，看味道會不會更明確，但是反而好像有點雜了。', 2),
 ('mojo-3', 'mojo-apple', '2026-12-14', null, null, true, 'HARIO V60 NEO01', '泰摩手沖壺', '1zpresso ZP-6',
  null, null, null, null, '4.5', null, '三段式沖煮（40-170-300），水柱放大，兩分鐘內沖完。',
  '風味有回歸乾淨，但是總覺得還是不夠明亮清楚。冷掉真的比較好喝。下次要直接來沖冰的。', 3),
 ('mojo-4', 'mojo-apple', '2026-12-19', null, '熱', true, 'HARIO V60 NEO01', '泰摩手沖壺', '1zpresso ZP-6',
  20, 300, null, '1:15', '4.5', '90 往下掉（無法控溫）', '三段式沖煮（40-170-300），用尖嘴壺，水柱都小小的。',
  '沖冷熱兩杯給媽媽喝。熱的意外滿好喝。', 4),
 ('mojo-5', 'mojo-apple', '2026-12-19', null, '冰', true, 'HARIO V60 NEO01', '泰摩手沖壺', '1zpresso ZP-6',
  15, 135, 90, null, '4.5', '90 往下掉（無法控溫）', '兩段式沖煮（40-135）',
  '果不其然，最後媽媽說冰的比較好喝，但說有一種蘋果枝的味道。', 5)
on conflict (id) do nothing;
