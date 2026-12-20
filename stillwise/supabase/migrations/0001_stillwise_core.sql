-- Timeless Wisdom Quotes core schema — v1 (from the Stillwise blueprint)
-- Source: Stillwise Application Master Prompt v1.0, sections 13 and 14.
-- This migration is ready to apply to a Supabase PostgreSQL project.
-- It is NOT applied in the local demonstration build because no project
-- credentials were supplied.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Editors must be assigned app_metadata.role = 'editor' in Supabase Auth.
-- Never grant this role from client-side data.
create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'editor', false);
$$;

grant execute on function public.is_editor() to anon, authenticated;
grant execute on function public.set_updated_at() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Editorial content tables
-- ---------------------------------------------------------------------------

create table public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  biography text,
  cultural_context text,
  birth_year integer,
  death_year integer,
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  work_title text not null,
  author text,
  edition text,
  publication_year integer,
  locator text,
  reference_url text,
  rights_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  asset_url text not null,
  alt_text text not null,
  creator text,
  license text,
  credit text,
  focal_point text,
  redistribution_allowed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),   -- canonical quotation identity
  author_id uuid not null references public.authors(id) on delete restrict,
  source_id uuid references public.sources(id) on delete set null,
  original_text text not null,
  original_language text,
  attribution_type text not null default 'direct'
    check (attribution_type in ('direct', 'excerpt', 'translation', 'dramatic_line', 'paraphrase')),
  verification_status text not null default 'unverified'
    check (verification_status in ('verified', 'pending', 'disputed', 'unverified')),
  rights_status text not null default 'unknown'
    check (rights_status in ('public_domain', 'rights_cleared', 'restricted', 'unknown')),
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'published', 'archived')),
  workflow_stage text not null default 'draft'
    check (workflow_stage in (
      'draft', 'source_review', 'attribution_verification', 'rights_review',
      'image_matching', 'editorial_approval', 'published', 'archived'
    )),
  editorial_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table public.quote_variants (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  text text not null,
  language text not null,
  translator text,
  edition text,
  rights_status text not null default 'unknown'
    check (rights_status in ('public_domain', 'rights_cleared', 'restricted', 'unknown')),
  source_id uuid references public.sources(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (quote_id, language, text)
);

create table public.quote_categories (
  quote_id uuid not null references public.quotes(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (quote_id, category_id)               -- mandatory UNIQUE (quote_id, category_id)
);

create table public.quote_images (
  quote_id uuid not null references public.quotes(id) on delete cascade,
  image_id uuid not null references public.images(id) on delete cascade,
  matching_type text not null default 'emotional'
    check (matching_type in ('direct', 'metaphorical', 'emotional')),
  emotional_theme text,
  is_primary boolean not null default false,
  primary key (quote_id, image_id)
);

-- A quotation may have only one primary image.
create unique index quote_images_one_primary
  on public.quote_images (quote_id)
  where is_primary;

-- ---------------------------------------------------------------------------
-- Private user tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quote_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quote_id uuid not null references public.quotes(id) on delete restrict,
  served_at timestamptz not null default now(),
  request_id text not null,
  unique (user_id, quote_id),                       -- mandatory
  unique (user_id, request_id)                      -- mandatory
);

create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  quote_id uuid not null references public.quotes(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, quote_id)                   -- mandatory UNIQUE (user_id, quote_id)
);

create table public.discovery_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_quote_id uuid references public.quotes(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  quote_id uuid not null references public.quotes(id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, quote_id)
);

create table public.editorial_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  quote_id uuid references public.quotes(id) on delete set null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index quotes_public_lookup_idx
  on public.quotes (publication_status, verification_status, rights_status, workflow_stage);

create index quotes_author_idx on public.quotes (author_id);
create index quotes_source_idx on public.quotes (source_id);
create index quote_categories_category_idx on public.quote_categories (category_id);
create index quote_variants_quote_idx on public.quote_variants (quote_id);
create index quote_images_image_idx on public.quote_images (image_id);
create index quote_history_user_served_idx on public.quote_history (user_id, served_at desc);
create index favorites_user_saved_idx on public.favorites (user_id, saved_at desc);
create index editorial_audit_created_idx on public.editorial_audit (created_at desc);

-- Updated-at triggers
drop trigger if exists trg_authors_updated_at on public.authors;
create trigger trg_authors_updated_at before update on public.authors
  for each row execute function public.set_updated_at();

drop trigger if exists trg_sources_updated_at on public.sources;
create trigger trg_sources_updated_at before update on public.sources
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_images_updated_at on public.images;
create trigger trg_images_updated_at before update on public.images
  for each row execute function public.set_updated_at();

drop trigger if exists trg_quotes_updated_at on public.quotes;
create trigger trg_quotes_updated_at before update on public.quotes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_discovery_state_updated_at on public.discovery_state;
create trigger trg_discovery_state_updated_at before update on public.discovery_state
  for each row execute function public.set_updated_at();

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at before update on public.notes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.authors enable row level security;
alter table public.sources enable row level security;
alter table public.categories enable row level security;
alter table public.images enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_variants enable row level security;
alter table public.quote_categories enable row level security;
alter table public.quote_images enable row level security;
alter table public.profiles enable row level security;
alter table public.quote_history enable row level security;
alter table public.favorites enable row level security;
alter table public.discovery_state enable row level security;
alter table public.notes enable row level security;
alter table public.editorial_audit enable row level security;

-- Public metadata is readable; editorial writes require the editor role.
drop policy if exists authors_public_read on public.authors;
create policy authors_public_read on public.authors
  for select to anon, authenticated using (true);

drop policy if exists authors_editor_all on public.authors;
create policy authors_editor_all on public.authors
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists sources_public_read on public.sources;
create policy sources_public_read on public.sources
  for select to anon, authenticated using (true);

drop policy if exists sources_editor_all on public.sources;
create policy sources_editor_all on public.sources
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated using (true);

drop policy if exists categories_editor_all on public.categories;
create policy categories_editor_all on public.categories
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists images_public_read on public.images;
create policy images_public_read on public.images
  for select to anon, authenticated using (true);

drop policy if exists images_editor_all on public.images;
create policy images_editor_all on public.images
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

-- Public quotation reads are restricted by the publication gates.
drop policy if exists quotes_public_read on public.quotes;
create policy quotes_public_read on public.quotes
  for select to anon, authenticated using (
    publication_status = 'published'
    and verification_status = 'verified'
    and rights_status in ('public_domain', 'rights_cleared')
    and workflow_stage = 'published'
  );

drop policy if exists quotes_editor_all on public.quotes;
create policy quotes_editor_all on public.quotes
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists quote_variants_public_read on public.quote_variants;
create policy quote_variants_public_read on public.quote_variants
  for select to anon, authenticated using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_variants.quote_id
        and q.publication_status = 'published'
        and q.verification_status = 'verified'
        and q.rights_status in ('public_domain', 'rights_cleared')
        and q.workflow_stage = 'published'
    )
  );

drop policy if exists quote_variants_editor_all on public.quote_variants;
create policy quote_variants_editor_all on public.quote_variants
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists quote_categories_public_read on public.quote_categories;
create policy quote_categories_public_read on public.quote_categories
  for select to anon, authenticated using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_categories.quote_id
        and q.publication_status = 'published'
        and q.verification_status = 'verified'
        and q.rights_status in ('public_domain', 'rights_cleared')
        and q.workflow_stage = 'published'
    )
  );

drop policy if exists quote_categories_editor_all on public.quote_categories;
create policy quote_categories_editor_all on public.quote_categories
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists quote_images_public_read on public.quote_images;
create policy quote_images_public_read on public.quote_images
  for select to anon, authenticated using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_images.quote_id
        and q.publication_status = 'published'
        and q.verification_status = 'verified'
        and q.rights_status in ('public_domain', 'rights_cleared')
        and q.workflow_stage = 'published'
    )
  );

drop policy if exists quote_images_editor_all on public.quote_images;
create policy quote_images_editor_all on public.quote_images
  for all to authenticated using (public.is_editor()) with check (public.is_editor());

-- Private user records. Users can access only their own rows.
drop policy if exists profiles_owner on public.profiles;
create policy profiles_owner on public.profiles
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists quote_history_owner on public.quote_history;
create policy quote_history_owner on public.quote_history
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists favorites_owner on public.favorites;
create policy favorites_owner on public.favorites
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists discovery_state_owner on public.discovery_state;
create policy discovery_state_owner on public.discovery_state
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists notes_owner on public.notes;
create policy notes_owner on public.notes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists editorial_audit_editor_read on public.editorial_audit;
create policy editorial_audit_editor_read on public.editorial_audit
  for select to authenticated using (public.is_editor());

-- ---------------------------------------------------------------------------
-- Public discovery view
-- ---------------------------------------------------------------------------

-- security_invoker ensures the view cannot bypass the RLS rules above.
create or replace view public.public_discoverable_quotes
with (security_invoker = true) as
select
  q.id,
  q.original_text,
  q.original_language,
  q.attribution_type,
  a.name as author_name,
  a.slug as author_slug,
  a.cultural_context,
  s.work_title as source_title,
  s.locator as source_locator,
  s.reference_url as source_url,
  q.editorial_note,
  q.published_at
from public.quotes q
join public.authors a on a.id = q.author_id
left join public.sources s on s.id = q.source_id
where q.publication_status = 'published'
  and q.verification_status = 'verified'
  and q.rights_status in ('public_domain', 'rights_cleared')
  and q.workflow_stage = 'published';

grant select on public.public_discoverable_quotes to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Server-side discovery RPC
-- ---------------------------------------------------------------------------

-- The client requests a stable request_id. A per-user advisory lock serializes
-- selection; unique constraints on quote_history prevent duplicates even if
-- the lock is bypassed. Repeating a request_id returns the original result.
create or replace function public.next_quote(
  p_request_id text,
  p_category_ids uuid[] default '{}'::uuid[]
)
returns table (
  quote_id uuid,
  quote_text text,
  author_name text,
  source_title text,
  exhausted boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_existing public.quote_history%rowtype;
  v_quote_id uuid;
begin
  if v_user is null then
    raise exception 'Authentication required for synchronized discovery';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user::text));

  select * into v_existing
  from public.quote_history
  where user_id = v_user and request_id = p_request_id;

  if found then
    return query
    select q.id, q.original_text, a.name, coalesce(s.work_title, ''), false
    from public.quotes q
    join public.authors a on a.id = q.author_id
    left join public.sources s on s.id = q.source_id
    where q.id = v_existing.quote_id;
    return;
  end if;

  select q.id into v_quote_id
  from public.quotes q
  where q.publication_status = 'published'
    and q.verification_status = 'verified'
    and q.rights_status in ('public_domain', 'rights_cleared')
    and q.workflow_stage = 'published'
    and not exists (
      select 1 from public.quote_history h
      where h.user_id = v_user and h.quote_id = q.id
    )
    and (
      coalesce(cardinality(p_category_ids), 0) = 0
      or exists (
        select 1 from public.quote_categories qc
        where qc.quote_id = q.id
          and qc.category_id = any (p_category_ids)
      )
    )
  order by random(), q.created_at
  limit 1;

  if v_quote_id is null then
    return query select null::uuid, null::text, null::text, null::text, true;
    return;
  end if;

  insert into public.quote_history (user_id, quote_id, request_id)
  values (v_user, v_quote_id, p_request_id);

  return query
  select q.id, q.original_text, a.name, coalesce(s.work_title, ''), false
  from public.quotes q
  join public.authors a on a.id = q.author_id
  left join public.sources s on s.id = q.source_id
  where q.id = v_quote_id;
end;
$$;

grant execute on function public.next_quote(text, uuid[]) to authenticated;

-- Merge local guest history/favorites into an account without duplicates.
-- Input arrays contain objects with canonical quote IDs and request IDs.
create or replace function public.merge_guest_data(
  p_history jsonb default '[]'::jsonb,
  p_favorites jsonb default '[]'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Authentication required for guest merge';
  end if;

  if coalesce(jsonb_typeof(p_history), '') = 'array' then
    insert into public.quote_history (user_id, quote_id, request_id, served_at)
    select
      v_user,
      (x ->> 'quote_id')::uuid,
      x ->> 'request_id',
      coalesce((x ->> 'served_at')::timestamptz, now())
    from jsonb_array_elements(p_history) as x
    where x ->> 'quote_id' is not null
      and x ->> 'request_id' is not null
      and exists (select 1 from public.quotes q where q.id = (x ->> 'quote_id')::uuid)
      and not exists (
        select 1 from public.quote_history h
        where h.user_id = v_user
          and (h.quote_id = (x ->> 'quote_id')::uuid or h.request_id = x ->> 'request_id')
      )
    on conflict (user_id, quote_id) do nothing;
  end if;

  if coalesce(jsonb_typeof(p_favorites), '') = 'array' then
    insert into public.favorites (user_id, quote_id, saved_at)
    select
      v_user,
      (x ->> 'quote_id')::uuid,
      coalesce((x ->> 'saved_at')::timestamptz, now())
    from jsonb_array_elements(p_favorites) as x
    where x ->> 'quote_id' is not null
      and exists (select 1 from public.quotes q where q.id = (x ->> 'quote_id')::uuid)
    on conflict (user_id, quote_id) do nothing;
  end if;
end;
$$;

grant execute on function public.merge_guest_data(jsonb, jsonb) to authenticated;
