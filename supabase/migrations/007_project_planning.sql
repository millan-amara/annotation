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
