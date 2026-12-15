-- Migration 004: a general, international contributor pool.
--
-- Profiles gain the details needed to match people to any project (languages
-- with regional variety and level, translation pairs, skills, equipment,
-- availability, experience). Payout details gain Payoneer, PayPal and
-- international bank transfer (IBAN / SWIFT). Run after 003. A fresh project
-- just runs schema.sql. SQL Editor -> New query -> paste -> Run.

alter table public.profiles
  -- [{ "language": "Spanish", "region": "Spain", "dialect": "", "level": "native" }]
  add column languages jsonb not null default '[]',
  -- [{ "from": "Polish", "to": "English" }]
  add column translation_pairs jsonb not null default '[]',
  add column skills text[] not null default '{}',
  add column equipment text[] not null default '{}',
  add column availability text,
  add column timezone text,
  add column experience text,
  add column portfolio_url text,
  add column heard_from text;

create index profiles_languages_idx on public.profiles using gin (languages);
create index profiles_skills_idx on public.profiles using gin (skills);

-- Payout methods beyond Kenya.
alter table public.payout_details
  drop constraint if exists payout_details_method_check,
  drop constraint if exists payout_details_check;

alter table public.payout_details
  add column account_email text,   -- Payoneer or PayPal account email
  add column iban text,
  add column bank_country text;

-- Existing bank rows were all Kenyan. Set before the new check needs it.
update public.payout_details set bank_country = 'Kenya'
where method = 'bank' and bank_country is null;

alter table public.payout_details
  add constraint payout_details_method_check
    check (method in ('mpesa', 'payoneer', 'paypal', 'bank')),
  add constraint payout_details_check check (
    (method = 'mpesa' and mpesa_number is not null and mpesa_name is not null)
    or (method in ('payoneer', 'paypal') and account_email is not null
        and account_name is not null)
    or (method = 'bank' and bank_name is not null and account_name is not null
        and bank_country is not null
        and (account_number is not null or iban is not null))
  );
