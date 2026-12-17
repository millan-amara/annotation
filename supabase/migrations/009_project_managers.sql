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
