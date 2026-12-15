-- Migration 005: optional CV upload on the contributor profile.
--
-- CVs go in a private storage bucket, one folder per contributor
-- ("<user id>/cv", replaced on each upload). A contributor can upload, replace, read and delete
-- only files in their own folder; admins can read all of them. Nothing in the
-- bucket is public: admins open CVs through short-lived signed links.
-- Run after 004. A fresh project runs schema.sql, then this.
-- SQL Editor -> New query -> paste -> Run.

alter table public.profiles add column if not exists cv_path text;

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
