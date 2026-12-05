-- 小猪与蜜蜂的游乐园 · Supabase 初始化
-- 在 Supabase 控制台 → SQL Editor 里整段粘贴执行

-- 1) 存整站数据（一段 JSON）
create table if not exists public.park_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.park_state enable row level security;
-- 服务端用 service_role key 访问，绕过 RLS；这里不放行匿名读写
-- （不要给 anon 任何策略，否则别人能直接改你的数据）

-- 2) 存照片/视频/音乐的桶
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do update set public = true;

-- 允许公开读取（网站要显示图片）
drop policy if exists "uploads public read" on storage.objects;
create policy "uploads public read"
  on storage.objects for select
  using (bucket_id = 'uploads');
