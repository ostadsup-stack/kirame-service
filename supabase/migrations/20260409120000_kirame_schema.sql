-- Kirame Service — schéma aligné sur lib/supabase.js
-- Exécuter dans Supabase : SQL Editor → New query → Run
-- Serveur Node : définir SUPABASE_SERVICE_ROLE_KEY + SUPABASE_URL dans .env (recommandé).
-- Les politiques anon ci-dessous restent utiles si vous n’utilisez que SUPABASE_ANON_KEY.

-- ——— Tables ———
create table if not exists public.contact (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nom text not null,
  email text not null,
  telephone text default '',
  ville text default '',
  services text default '',
  message text default ''
);

create table if not exists public.devis (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nom text not null,
  email text not null,
  telephone text default '',
  services text default '',
  marque text default '',
  quantite text default '',
  date_souhaitee text default '',
  description text default ''
);

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  phone text not null,
  direction text not null default '',
  body text default '',
  msg_type text default 'text',
  metadata jsonb
);

create table if not exists public.whatsapp_conversations (
  phone text primary key,
  current_step text not null default 'welcome',
  updated_at timestamptz not null default now()
);

-- ——— RLS ———
alter table public.contact enable row level security;
alter table public.devis enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.whatsapp_conversations enable row level security;

-- ——— Policies (clé anon = même usage que server.js) ———
drop policy if exists "contact_insert_anon" on public.contact;
create policy "contact_insert_anon"
  on public.contact for insert to anon
  with check (true);

drop policy if exists "devis_insert_anon" on public.devis;
create policy "devis_insert_anon"
  on public.devis for insert to anon
  with check (true);

drop policy if exists "whatsapp_messages_insert_anon" on public.whatsapp_messages;
create policy "whatsapp_messages_insert_anon"
  on public.whatsapp_messages for insert to anon
  with check (true);

drop policy if exists "whatsapp_conversations_insert_anon" on public.whatsapp_conversations;
create policy "whatsapp_conversations_insert_anon"
  on public.whatsapp_conversations for insert to anon
  with check (true);

drop policy if exists "whatsapp_conversations_update_anon" on public.whatsapp_conversations;
create policy "whatsapp_conversations_update_anon"
  on public.whatsapp_conversations for update to anon
  using (true)
  with check (true);

-- ——— Privilèges (insert côté API Node avec SUPABASE_ANON_KEY) ———
grant usage on schema public to anon;
grant insert on public.contact to anon;
grant insert on public.devis to anon;
grant insert on public.whatsapp_messages to anon;
grant insert, update on public.whatsapp_conversations to anon;
