-- Migration 006: projects managed from the admin panel, and generic work logs.
--
-- Projects used to be defined in code (client/src/data/portal.js); they now
-- live in this table and are created, opened and closed under Admin ->
-- Projects. Submissions become a general work log: a quantity in the
-- project's unit (minutes, hours, items or tasks) instead of clips and
-- minutes of video. Run after 005.

-- ---------------------------------------------------------------------------
-- Projects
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

-- Applications and submissions point at real projects from now on. NOT VALID
-- skips checking any older rows; a project with applications can't be
-- deleted, only closed.
alter table public.applications
  add constraint applications_project_fkey foreign key (project)
  references public.projects (slug) on update cascade not valid;

alter table public.submissions
  add constraint submissions_project_fkey foreign key (project)
  references public.projects (slug) on update cascade not valid;

-- ---------------------------------------------------------------------------
-- Submissions become a general work log
-- ---------------------------------------------------------------------------

alter table public.submissions rename column minutes_submitted to quantity;
alter table public.submissions rename column minutes_accepted to quantity_accepted;

alter table public.submissions
  alter column category drop not null,
  alter column clip_count drop not null,
  alter column files_url drop not null,
  add column unit text not null default 'minutes'
    check (unit in ('minutes', 'hours', 'items', 'tasks'));

create or replace function public.guard_submission()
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

-- Contributors log work only on open projects that take contributor logs,
-- and only once approved. Admins can record work for anyone.
drop policy "Log submissions for approved projects" on public.submissions;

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
