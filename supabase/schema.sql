-- TOVA MVP v2 database foundation
-- Run in the Supabase SQL editor for a fresh development project.

create extension if not exists pgcrypto;

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid references companies(id) on delete set null,
  full_name text,
  role text not null default 'operator',
  created_at timestamptz not null default now()
);

create table if not exists recovery_jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  created_by uuid references profiles(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','active','complete','cancelled')),
  dispatch_number text,
  call_type text,
  requested_by text,
  incident_date timestamptz,
  location text,
  vehicle_year text,
  vehicle_make text,
  vehicle_model text,
  vehicle_color text,
  vin text,
  plate text,
  operator_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references recovery_jobs(id) on delete cascade,
  image_path text not null,
  photo_type text not null default 'scene',
  ai_description text,
  operator_confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists recovery_reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references recovery_jobs(id) on delete cascade,
  report_type text not null,
  report_text text not null default '',
  ai_generated boolean not null default true,
  operator_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists job_services (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references recovery_jobs(id) on delete cascade,
  service_name text not null,
  quantity numeric not null default 1,
  rate numeric not null default 0,
  total numeric generated always as (quantity * rate) stored,
  description text,
  created_at timestamptz not null default now()
);

-- Create a profile row whenever a user signs up. Company is attached during first-time setup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Private bucket for scene/recovery media.
insert into storage.buckets (id, name, public)
values ('recovery-media', 'recovery-media', false)
on conflict (id) do update set public = false;

alter table companies enable row level security;
alter table profiles enable row level security;
alter table recovery_jobs enable row level security;
alter table job_photos enable row level security;
alter table recovery_reports enable row level security;
alter table job_services enable row level security;

-- Helpers keep policies readable.
create or replace function public.current_company_id()
returns uuid
language sql
stable
security definer set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

-- During onboarding, a signed-in user may create a company; after that they can only see their own company.
drop policy if exists "authenticated users can create company" on companies;
create policy "authenticated users can create company" on companies for insert to authenticated with check (auth.uid() is not null);

drop policy if exists "members can read own company" on companies;
create policy "members can read own company" on companies for select to authenticated using (id = public.current_company_id());

drop policy if exists "users can read own profile" on profiles;
create policy "users can read own profile" on profiles for select to authenticated using (id = auth.uid());

drop policy if exists "users can finish own profile" on profiles;
create policy "users can finish own profile" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "company members can read jobs" on recovery_jobs;
create policy "company members can read jobs" on recovery_jobs for select to authenticated using (company_id = public.current_company_id());

drop policy if exists "company members can create jobs" on recovery_jobs;
create policy "company members can create jobs" on recovery_jobs for insert to authenticated with check (company_id = public.current_company_id() and created_by = auth.uid());

drop policy if exists "company members can update jobs" on recovery_jobs;
create policy "company members can update jobs" on recovery_jobs for update to authenticated using (company_id = public.current_company_id()) with check (company_id = public.current_company_id());

-- Child records inherit access through their job.
create or replace function public.can_access_job(target_job uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.recovery_jobs j
    where j.id = target_job and j.company_id = public.current_company_id()
  );
$$;

drop policy if exists "company members can manage job photos" on job_photos;
create policy "company members can manage job photos" on job_photos for all to authenticated using (public.can_access_job(job_id)) with check (public.can_access_job(job_id));

drop policy if exists "company members can manage reports" on recovery_reports;
create policy "company members can manage reports" on recovery_reports for all to authenticated using (public.can_access_job(job_id)) with check (public.can_access_job(job_id));

drop policy if exists "company members can manage services" on job_services;
create policy "company members can manage services" on job_services for all to authenticated using (public.can_access_job(job_id)) with check (public.can_access_job(job_id));

-- Storage path format: company_id/job_id/file.jpg
-- The first path folder must equal the user's company id.
drop policy if exists "company members can upload recovery media" on storage.objects;
create policy "company members can upload recovery media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'recovery-media'
  and (storage.foldername(name))[1] = public.current_company_id()::text
);

drop policy if exists "company members can read recovery media" on storage.objects;
create policy "company members can read recovery media"
on storage.objects for select to authenticated
using (
  bucket_id = 'recovery-media'
  and (storage.foldername(name))[1] = public.current_company_id()::text
);

drop policy if exists "company members can delete recovery media" on storage.objects;
create policy "company members can delete recovery media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'recovery-media'
  and (storage.foldername(name))[1] = public.current_company_id()::text
);
