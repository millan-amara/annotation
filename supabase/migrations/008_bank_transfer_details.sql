-- Keep transfer instructions in the existing owner/admin-only payout record.
alter table public.payout_details
  add column if not exists beneficiary_address text,
  add column if not exists bank_address text,
  add column if not exists routing_code text,
  add column if not exists intermediary_details text;
