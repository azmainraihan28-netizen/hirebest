
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Screenings
create table public.screenings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Screening',
  jd_text text not null default '',
  jd_filename text,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.screenings enable row level security;
create policy "owner select screenings" on public.screenings for select using (auth.uid() = user_id);
create policy "owner insert screenings" on public.screenings for insert with check (auth.uid() = user_id);
create policy "owner update screenings" on public.screenings for update using (auth.uid() = user_id);
create policy "owner delete screenings" on public.screenings for delete using (auth.uid() = user_id);
create index on public.screenings (user_id, created_at desc);

-- Candidates
create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  screening_id uuid not null references public.screenings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  filename text not null,
  name text,
  email text,
  phone text,
  experience_years numeric,
  matched_skills jsonb default '[]'::jsonb,
  missing_skills jsonb default '[]'::jsonb,
  match_score integer,
  category text,
  reasoning text,
  highlights text,
  raw_text text,
  file_url text,
  status text not null default 'pending',
  error_message text,
  created_at timestamptz not null default now()
);
alter table public.candidates enable row level security;
create policy "owner select candidates" on public.candidates for select using (auth.uid() = user_id);
create policy "owner insert candidates" on public.candidates for insert with check (auth.uid() = user_id);
create policy "owner update candidates" on public.candidates for update using (auth.uid() = user_id);
create policy "owner delete candidates" on public.candidates for delete using (auth.uid() = user_id);
create index on public.candidates (screening_id, match_score desc);

-- Storage bucket
insert into storage.buckets (id, name, public) values ('resumes', 'resumes', false)
  on conflict (id) do nothing;

create policy "Users upload own resumes" on storage.objects for insert
  with check (bucket_id='resumes' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users read own resumes" on storage.objects for select
  using (bucket_id='resumes' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users delete own resumes" on storage.objects for delete
  using (bucket_id='resumes' and auth.uid()::text = (storage.foldername(name))[1]);
