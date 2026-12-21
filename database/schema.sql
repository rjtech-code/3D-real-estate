-- VultusGo production foundation (Supabase PostgreSQL)
create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  role text not null default 'buyer' check (role in ('buyer','admin')),
  password_hash text not null,
  password_salt text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null default 'Apartment',
  city text,
  summary text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  featured boolean not null default false,
  price_from numeric(14,2),
  specs jsonb not null default '{}'::jsonb,
  scene_config jsonb not null default '{}'::jsonb,
  media jsonb not null default '[]'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists properties_public_order on public.properties(status, featured desc, created_at desc);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  property_id uuid not null references public.properties(id) on delete cascade,
  name text not null,
  email text not null,
  phone text not null,
  message text,
  request_type text not null default 'callback' check (request_type in ('site_visit','callback','purchase')),
  status text not null default 'new' check (status in ('new','contacted','visit_scheduled','closed')),
  created_at timestamptz not null default now()
);
create index if not exists inquiries_created_order on public.inquiries(created_at desc);

create table if not exists public.favorites (
  user_id uuid not null references public.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

-- Admin APIs use the server-only service role key. Never expose that key to browser code.
-- Buyers have no write API for properties, scene_config, media or the asset library.

-- Deny direct browser access. Serverless functions use the service-role key, which bypasses RLS.
alter table public.users enable row level security;
alter table public.properties enable row level security;
alter table public.inquiries enable row level security;
alter table public.favorites enable row level security;


-- Publicly readable 3D models; uploads are only issued through the admin-only signed URL API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-assets', 'property-assets', true, 52428800, array['model/gltf-binary'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;


create table if not exists public.asset_library (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Imported model',
  model_url text not null unique,
  width numeric(7,2) not null default 1.5,
  depth numeric(7,2) not null default 1.5,
  color text not null default '#a58b70',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists asset_library_created_order on public.asset_library(created_at desc);
alter table public.asset_library enable row level security;


create table if not exists public.layout_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  template_type text not null check (template_type in ('flat','villa','room')),
  template_config jsonb not null default '{}'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists layout_templates_type_order on public.layout_templates(template_type, created_at desc);
alter table public.layout_templates enable row level security;


create table if not exists public.scene_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  template_type text not null check (template_type in ('flat','room')),
  data jsonb not null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists scene_templates_type_order on public.scene_templates(template_type, created_at desc);
alter table public.scene_templates enable row level security;
