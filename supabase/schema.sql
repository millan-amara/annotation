-- Peskaya contributor portal: tables, access rules and triggers.
--
-- The complete current schema, for a brand-new database: SQL Editor -> New
-- query -> paste -> Run. It already includes every file in migrations/, so
-- after running it mark them all applied (docs/portal-setup.md) and let the
-- GitHub workflow apply only newer ones.
-- See docs/portal-setup.md for the rest of the setup.
--
-- Access model, enforced here rather than in the browser (the browser is not
-- trusted; anyone can call the API with the public key):
--   - A contributor can read their own rows and nothing else.
--   - A contributor can edit their own profile details, but not their admin
--     flag.
--   - A contributor applies to each project separately; approval and the
--     Drive folder are set per project, by an admin.
--   - A contributor can log submissions only for projects they're approved
--     on, and cannot set review results.
--   - Consent records are append-only. Withdrawal is a new row, never an edit,
--     so there is always a record of what was agreed and when.
--   - Payout details (M-Pesa or bank) are readable by their owner and admins.
--   - Payments are written by admins only.
--   - Project managers, assigned per project by an admin, can decide
--     applications, review work and record work on those projects only.
--     They can't edit projects, set amounts, or see payout details.

-- ---------------------------------------------------------------------------
-- Profiles: one per signed-up user, created automatically at sign-up.
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  country text,
  city text,
  -- [{ "language": "Spanish", "region": "Spain", "dialect": "", "level": "native" }]
  languages jsonb not null default '[]',
  -- [{ "from": "Polish", "to": "English" }]
  translation_pairs jsonb not null default '[]',
  skills text[] not null default '{}',
  equipment text[] not null default '{}',
  availability text,
  timezone text,
  experience text,
  portfolio_url text,
  cv_path text,                -- in the private "cvs" bucket (migration 005)
  heard_from text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_languages_idx on public.profiles using gin (languages);
create index profiles_skills_idx on public.profiles using gin (skills);

-- Security definer so policies can call it without recursing into the
-- profiles policies themselves.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_admin from public.profiles where id = auth.uid()),
    false
  );
$$;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- auth.uid() is null when you run SQL in the dashboard editor, which is how
-- the first admin gets set (see docs/portal-setup.md).
create function public.protect_profile_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.is_admin is distinct from old.is_admin
      or new.email is distinct from old.email then
      raise exception 'Only an administrator can change that field';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

alter table public.profiles enable row level security;

create policy "Read own profile, admins read all" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "Update own profile, admins update all" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Consents: append-only log. One row per checkbox per time it was answered.
-- ---------------------------------------------------------------------------

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  form text not null,          -- 'roster', or a project slug
  form_version text not null,
  item_key text not null,
  accepted boolean not null,
  wording text not null,       -- the exact text the contributor saw
  created_at timestamptz not null default now()
);

create index consents_user_id_idx on public.consents (user_id);

-- The timestamp is evidence; don't let the browser supply it.
create function public.stamp_created_at()
returns trigger
language plpgsql
as $$
begin
  new.created_at := now();
  return new;
end;
$$;

create trigger stamp_consent_time
  before insert on public.consents
  for each row execute function public.stamp_created_at();

alter table public.consents enable row level security;

create policy "Read own consents, admins read all" on public.consents
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Record own consent" on public.consents
  for insert with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Projects: created, opened and closed by admins under Admin -> Projects.
-- ---------------------------------------------------------------------------

create table public.projects (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  kind text,                   -- e.g. 'Speech recording', shown above the title
  location text,               -- e.g. 'Spain', when the project is limited to one place
  status text not null default 'draft'
    check (status in ('draft', 'open', 'closed')),
  summary text not null default '',
  categories_label text,       -- heading for `categories`, e.g. 'What you record'
  categories text[] not null default '{}',
  needs text[] not null default '{}',
  checklist text[] not null default '{}',
  -- [{ "key", "type": "multi" | "number" | "text", "label", "hint", "options", "optional" }]
  questions jsonb not null default '[]',
  -- [["Resolution", "1080p or higher"], ...]
  spec jsonb not null default '[]',
  payment text not null default '',
  unit text not null default 'tasks'
    check (unit in ('minutes', 'hours', 'items', 'tasks')),
  rate numeric(10, 4) check (rate >= 0),   -- USD per unit; pre-fills review amounts
  contributor_logging boolean not null default true,  -- false: admins record the work
  -- Who the project recruits, for the contributor search:
  -- { "language", "region", "level", "skill", "equipment", "country" }
  target jsonb not null default '{}',
  -- { "version": "1", "notice": [{ "heading", "body" }], "items": [{ "key", "required", "text" }] }
  consent jsonb not null default '{"version": "1", "notice": [], "items": []}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The consent version moves on whenever the wording changes, so approved
-- contributors are asked to agree again; it is never set by the browser.
create function public.guard_project()
returns trigger
language plpgsql
as $$
declare
  previous integer;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.consent := jsonb_set(new.consent, '{version}', '"1"');
  else
    previous := coalesce(nullif(split_part(old.consent ->> 'version', '.', 1), '')::integer, 0);
    if (new.consent - 'version') is distinct from (old.consent - 'version') then
      new.consent := jsonb_set(new.consent, '{version}', to_jsonb((previous + 1)::text));
    else
      new.consent := jsonb_set(new.consent, '{version}', to_jsonb(previous::text));
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_project
  before insert or update on public.projects
  for each row execute function public.guard_project();

alter table public.projects enable row level security;

-- Anyone, signed in or not, can read projects that are open or closed: the
-- public contributor page lists open ones. Drafts are for admins only.
create policy "Read published projects, admins read all" on public.projects
  for select using (status in ('open', 'closed') or public.is_admin());

create policy "Admins create projects" on public.projects
  for insert with check (public.is_admin());

create policy "Admins edit projects" on public.projects
  for update using (public.is_admin());

create policy "Admins delete projects" on public.projects
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Applications: one per contributor per project. Approval, the contributor's
-- Drive folder and their answers to the project's questions live here, so
-- being approved for one project says nothing about the next.
-- ---------------------------------------------------------------------------

create table public.applications (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  project text not null references public.projects (slug) on update cascade,
  answers jsonb not null default '{}',
  status text not null default 'applied'
    check (status in ('applied', 'approved', 'paused', 'rejected', 'withdrawn')),
  drive_folder_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, project)
);

create index applications_project_idx on public.applications (project, status);

-- A contributor may edit their answers, withdraw, and re-apply after
-- withdrawing. Everything else (approval, Drive folder) is an admin's call.
-- auth.uid() is null in the SQL editor, which is trusted like an admin.
create function public.guard_application()
returns trigger
language plpgsql
as $$
declare
  contributor boolean := auth.uid() is not null and not public.is_admin();
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    if contributor then
      new.status := 'applied';
      new.drive_folder_url := null;
    end if;
  elsif contributor then
    if new.user_id is distinct from old.user_id
      or new.project is distinct from old.project
      or new.drive_folder_url is distinct from old.drive_folder_url
      or (new.status is distinct from old.status and not (
        (new.status = 'withdrawn' and old.status in ('applied', 'approved', 'paused'))
        or (new.status = 'applied' and old.status = 'withdrawn')
      )) then
      raise exception 'Only an administrator can change that field';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger guard_application
  before insert or update on public.applications
  for each row execute function public.guard_application();

alter table public.applications enable row level security;

create policy "Read own applications, admins read all" on public.applications
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Apply to projects" on public.applications
  for insert with check (user_id = auth.uid());

-- Recruitment closes at midnight after the deadline in Nairobi.
-- An expired project stays open for approved contributors to submit work.
alter table public.projects
  add column if not exists application_deadline date,
  add column if not exists contributor_target integer check (contributor_target > 0),
  add column if not exists workload text,
  add column if not exists instructions text;

create or replace function public.check_recruitment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.status <> 'applied' or old.status = 'applied' then
      return new;
    end if;
  end if;
  if not exists (
    select 1 from public.projects p
    where p.slug = new.project and p.status = 'open'
      and (p.application_deadline is null or
           p.application_deadline >= (now() at time zone 'Africa/Nairobi')::date)
  ) then
    raise exception 'This project is no longer accepting applications.';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_recruitment on public.applications;
create trigger validate_recruitment
  before insert or update on public.applications
  for each row execute function public.check_recruitment();

create policy "Update own application, admins update all" on public.applications
  for update using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Submissions: a work log. A contributor logs work done (a quantity in the
-- project's unit), or an admin records it; an admin reviews it and records
-- the quantity accepted, the amount and feedback.
-- ---------------------------------------------------------------------------

create table public.submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  project text not null references public.projects (slug) on update cascade,
  category text,
  clip_count integer check (clip_count > 0),
  quantity numeric(7, 1) not null check (quantity > 0),
  unit text not null default 'minutes'
    check (unit in ('minutes', 'hours', 'items', 'tasks')),
  files_url text,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'partial', 'rejected')),
  quantity_accepted numeric(7, 1) check (quantity_accepted >= 0),
  amount numeric(10, 2) check (amount >= 0),
  currency text not null default 'USD',
  feedback text,
  reviewed_at timestamptz,
  pay_period text check (pay_period ~ '^\d{4}-\d{2}$'),  -- 'YYYY-MM', set on acceptance
  created_at timestamptz not null default now()
);

create index submissions_user_id_idx on public.submissions (user_id);

create function public.guard_submission()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    -- The unit is the project's, whatever the browser sent.
    new.unit := coalesce((select p.unit from public.projects p where p.slug = new.project), new.unit);
    if not public.is_admin() then
      new.status := 'pending';
      new.quantity_accepted := null;
      new.amount := null;
      new.feedback := null;
      new.reviewed_at := null;
      new.pay_period := null;
    elsif new.status <> 'pending' then
      -- An admin recording work directly is also reviewing it.
      new.reviewed_at := now();
    end if;
  elsif new.status is distinct from old.status
    or new.quantity_accepted is distinct from old.quantity_accepted
    or new.amount is distinct from old.amount then
    new.reviewed_at := now();
  end if;

  -- The pay period is the month (Nairobi time) the work was first accepted.
  -- It is set once, so editing a review later never moves earnings into a
  -- different month; an admin can still change it deliberately.
  if new.status in ('accepted', 'partial') then
    if new.pay_period is null then
      new.pay_period := to_char(now() at time zone 'Africa/Nairobi', 'YYYY-MM');
    end if;
  else
    new.pay_period := null;
  end if;
  return new;
end;
$$;

create trigger guard_submission
  before insert or update on public.submissions
  for each row execute function public.guard_submission();

alter table public.submissions enable row level security;

create policy "Read own submissions, admins read all" on public.submissions
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Log submissions for approved projects" on public.submissions
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.applications a
      where a.user_id = auth.uid()
        and a.project = submissions.project
        and a.status = 'approved'
    )
    and exists (
      select 1 from public.projects p
      where p.slug = submissions.project
        and p.status = 'open'
        and p.contributor_logging
    )
  );

create policy "Admins record work" on public.submissions
  for insert with check (public.is_admin());

create policy "Admins review submissions" on public.submissions
  for update using (public.is_admin());

create policy "Withdraw own pending submission" on public.submissions
  for delete using (
    (user_id = auth.uid() and status = 'pending') or public.is_admin()
  );

-- ---------------------------------------------------------------------------
-- Payout details: how a contributor wants to be paid. One row per contributor,
-- kept apart from the profile so bank details are only loaded where needed.
-- ---------------------------------------------------------------------------

create table public.payout_details (
  user_id uuid primary key default auth.uid()
    references public.profiles (id) on delete cascade,
  method text not null
    constraint payout_details_method_check
    check (method in ('mpesa', 'payoneer', 'paypal', 'bank')),
  mpesa_number text,
  mpesa_name text,             -- as registered with M-Pesa, checked when sending
  account_email text,          -- Payoneer or PayPal account email
  bank_name text,
  bank_branch text,
  bank_country text,
  account_name text,           -- the name the account is held in
  account_number text,
  iban text,
  swift_code text,             -- only needed for banks outside Kenya
  beneficiary_address text,
  bank_address text,
  routing_code text,
  intermediary_details text,
  updated_at timestamptz not null default now(),
  constraint payout_details_check check (
    (method = 'mpesa' and mpesa_number is not null and mpesa_name is not null)
    or (method in ('payoneer', 'paypal') and account_email is not null
        and account_name is not null)
    or (method = 'bank' and bank_name is not null and account_name is not null
        and bank_country is not null
        and (account_number is not null or iban is not null))
  )
);

create function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_payout_details
  before insert or update on public.payout_details
  for each row execute function public.touch_updated_at();

alter table public.payout_details enable row level security;

create policy "Read own payout details, admins read all" on public.payout_details
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Add own payout details" on public.payout_details
  for insert with check (user_id = auth.uid());

create policy "Update own payout details" on public.payout_details
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Payments: written by admins, visible to the contributor they were paid to.
-- ---------------------------------------------------------------------------

create table public.payments (
  id bigint generated always as identity primary key,
  -- Restrict, not cascade: a payment record outlives an account deletion
  -- request and has to be dealt with deliberately.
  user_id uuid not null references public.profiles (id) on delete restrict,
  amount numeric(10, 2) not null check (amount > 0),
  currency text not null default 'USD',
  method text not null default 'M-Pesa',  -- 'M-Pesa', 'Payoneer', 'PayPal' or 'Bank transfer'
  reference text,
  paid_on date not null default current_date,
  period text check (period ~ '^\d{4}-\d{2}$'),  -- the pay period this settles
  local_amount numeric(12, 2) check (local_amount > 0),  -- what was sent, e.g. KES
  local_currency text,
  exchange_rate numeric(12, 4) check (exchange_rate > 0),
  rate_source text,
  note text,
  created_at timestamptz not null default now()
);

create index payments_user_id_idx on public.payments (user_id);

alter table public.payments enable row level security;

create policy "Read own payments, admins read all" on public.payments
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Admins record payments" on public.payments
  for insert with check (public.is_admin());

create policy "Admins correct payments" on public.payments
  for update using (public.is_admin());

create policy "Admins delete payments" on public.payments
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- CV storage: a private bucket, one folder per contributor.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cvs',
  'cvs',
  false,
  5242880,  -- 5 MB
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

create policy "Upload own CV" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Read own CV, admins read all" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cvs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy "Replace own CV" on storage.objects
  for update to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Delete own CV" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Project managers (migration 009). Replaces guard_application and
-- guard_submission above with versions that know about managers.
-- ---------------------------------------------------------------------------

-- Project managers: staff an admin assigns to specific projects.
--
-- On an assigned project a manager can read and decide applications, read the
-- profiles and CVs of that project's applicants, review submissions and record
-- work. Amounts follow the project rate; a manager cannot type one. Managers
-- cannot edit projects, see payout details or payments, or see anything on a
-- project they are not assigned to. Admins keep full access.

create table if not exists public.project_managers (
  project text not null references public.projects (slug) on update cascade on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project, user_id)
);

create index if not exists project_managers_user_id_idx on public.project_managers (user_id);

alter table public.project_managers enable row level security;

drop policy if exists "Read own assignments, admins read all" on public.project_managers;
create policy "Read own assignments, admins read all" on public.project_managers
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins assign managers" on public.project_managers;
create policy "Admins assign managers" on public.project_managers
  for insert with check (public.is_admin());

drop policy if exists "Admins remove managers" on public.project_managers;
create policy "Admins remove managers" on public.project_managers
  for delete using (public.is_admin());

-- True for admins, and for managers assigned to the project.
create or replace function public.manages(target text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1 from public.project_managers m
    where m.project = target and m.user_id = auth.uid()
  );
$$;

-- True for admins, and for managers of a project the person applied to.
-- Takes text so storage policies can pass a folder name safely.
create or replace function public.manages_user(target text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1 from public.applications a
    join public.project_managers m on m.project = a.project
    where a.user_id::text = target and m.user_id = auth.uid()
  );
$$;

-- Read access.
drop policy if exists "Managers read their applicants" on public.profiles;
create policy "Managers read their applicants" on public.profiles
  for select using (public.manages_user(id::text));

drop policy if exists "Managers read assigned projects" on public.projects;
create policy "Managers read assigned projects" on public.projects
  for select using (public.manages(slug));

drop policy if exists "Managers read project applications" on public.applications;
create policy "Managers read project applications" on public.applications
  for select using (public.manages(project));

drop policy if exists "Managers read project submissions" on public.submissions;
create policy "Managers read project submissions" on public.submissions
  for select using (public.manages(project));

drop policy if exists "Managers read applicant CVs" on storage.objects;
create policy "Managers read applicant CVs" on storage.objects
  for select to authenticated
  using (bucket_id = 'cvs' and public.manages_user((storage.foldername(name))[1]));

-- Write access. Without a WITH CHECK clause the USING clause also applies to
-- the new row, so nothing can be moved onto a project the manager doesn't run.
drop policy if exists "Managers decide project applications" on public.applications;
create policy "Managers decide project applications" on public.applications
  for update using (public.manages(project));

drop policy if exists "Managers review project submissions" on public.submissions;
create policy "Managers review project submissions" on public.submissions
  for update using (public.manages(project));

drop policy if exists "Managers record project work" on public.submissions;
create policy "Managers record project work" on public.submissions
  for insert with check (
    public.manages(project)
    and exists (
      select 1 from public.applications a
      where a.user_id = submissions.user_id
        and a.project = submissions.project
        and a.status = 'approved'
    )
  );

-- Applications: a manager may change the status and work folder of someone
-- else's application on their project, and nothing else.
create or replace function public.guard_application()
returns trigger
language plpgsql
as $$
declare
  admin boolean := auth.uid() is null or public.is_admin();
  manager boolean := false;
begin
  if tg_op = 'UPDATE' and not admin then
    manager := old.user_id is distinct from auth.uid() and public.manages(old.project);
  end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    if not admin then
      new.status := 'applied';
      new.drive_folder_url := null;
    end if;
  elsif manager then
    if new.user_id is distinct from old.user_id
      or new.project is distinct from old.project
      or new.answers is distinct from old.answers then
      raise exception 'Only an administrator can change that field';
    end if;
  elsif not admin then
    if new.user_id is distinct from old.user_id
      or new.project is distinct from old.project
      or new.drive_folder_url is distinct from old.drive_folder_url
      or (new.status is distinct from old.status and not (
        (new.status = 'withdrawn' and old.status in ('applied', 'approved', 'paused'))
        or (new.status = 'applied' and old.status = 'withdrawn')
      )) then
      raise exception 'Only an administrator can change that field';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- Submissions: a manager's review or recorded work gets its amount from the
-- project rate. Without a rate the amount stays for an admin to set.
create or replace function public.guard_submission()
returns trigger
language plpgsql
as $$
declare
  admin boolean := public.is_admin();
  manager boolean := false;
  project_rate numeric;
begin
  if not admin and auth.uid() is not null then
    manager := new.user_id is distinct from auth.uid() and public.manages(new.project);
  end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    -- The unit is the project's, whatever the browser sent.
    new.unit := coalesce((select p.unit from public.projects p where p.slug = new.project), new.unit);
    if manager then
      new.pay_period := null;
    elsif not admin then
      new.status := 'pending';
      new.quantity_accepted := null;
      new.amount := null;
      new.feedback := null;
      new.reviewed_at := null;
      new.pay_period := null;
    end if;
  elsif manager then
    if new.user_id is distinct from old.user_id
      or new.project is distinct from old.project
      or new.quantity is distinct from old.quantity
      or new.unit is distinct from old.unit then
      raise exception 'Only an administrator can change that field';
    end if;
    new.pay_period := old.pay_period;
  end if;

  if manager then
    new.currency := 'USD';
    if new.status = 'pending' then
      new.quantity_accepted := null;
      new.amount := null;
    elsif new.status = 'rejected' then
      new.quantity_accepted := 0;
      new.amount := 0;
    else
      if new.quantity_accepted is null or new.quantity_accepted <= 0
        or new.quantity_accepted > new.quantity then
        raise exception 'The accepted quantity must be more than zero and no more than the quantity submitted.';
      end if;
      select p.rate into project_rate from public.projects p where p.slug = new.project;
      if project_rate is not null then
        new.amount := round(new.quantity_accepted * project_rate, 2);
      elsif tg_op = 'UPDATE' and old.status in ('accepted', 'partial') then
        new.amount := old.amount;
      else
        new.amount := null;
      end if;
    end if;
  end if;

  if tg_op = 'INSERT' then
    -- Work recorded directly is also reviewed.
    if new.status <> 'pending' then
      new.reviewed_at := now();
    end if;
  elsif new.status is distinct from old.status
    or new.quantity_accepted is distinct from old.quantity_accepted
    or new.amount is distinct from old.amount then
    new.reviewed_at := now();
  end if;

  -- The pay period is the month (Nairobi time) the work was first accepted.
  -- It is set once, so editing a review later never moves earnings into a
  -- different month; an admin can still change it deliberately.
  if new.status in ('accepted', 'partial') then
    if new.pay_period is null then
      new.pay_period := to_char(now() at time zone 'Africa/Nairobi', 'YYYY-MM');
    end if;
  else
    new.pay_period := null;
  end if;
  return new;
end;
$$;
