# Contributor portal: setup

The portal lives at `/user/*` (`/user/login` to start). Contributors sign up,
build a profile (languages, skills, equipment, availability, optional CV),
accept the contributor agreement, apply to open projects, log work, choose how
to be paid (Payoneer, bank transfer, PayPal or M-Pesa) and see their reviews
and payments. Admins search the contributor pool, approve applications,
review submissions and record payments, all from `/user/admin`.

Project files themselves never touch the portal: they stay in Google Drive or
the client's own tools.

## 1. Create the Supabase project

1. Sign up at supabase.com and create a project. Choose the region closest to
   Kenya that is offered (currently Europe, e.g. Frankfurt or London, is the
   usual choice).
2. **SQL Editor -> New query**, paste all of `supabase/schema.sql`, **Run**.
3. **Project Settings -> API**: copy the project URL and the anon (publishable)
   key.

### Updating an existing database

Migrations apply themselves: the `Database migrations` GitHub workflow runs
any new file in `supabase/migrations/` when it reaches `main`. Name new files
with the next number (`006_...sql`, `007_...sql`) and never edit one that has
already run; write a new one instead.

One-time setup per database:
1. Add the `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` repository
   secrets (see the workflow file).
2. Tell Supabase which migrations were pasted in by hand, so they aren't run
   twice: `npx supabase login`, `npx supabase link --project-ref
   ozbxhtexffxnsgdyiaqv`, then `npx supabase migration repair --remote --status
   applied 001 002 003` (add any later ones you ran by hand).

What each migration does:
- `001_payout_details.sql` moves payment details off the profile into their
  own table and carries over any M-Pesa numbers already entered.
- `002_applications.sql` moves approval, Drive folders and project answers
  from the profile to per-project applications, carrying existing profiles
  over as applications to the first video project.
- `003_pay_periods.sql` adds monthly pay periods and USD amounts, with the
  local amount, exchange rate and rate source on each payment.
- `004_contributor_pool.sql` turns the profile into a general contributor
  profile (languages with variety and level, translation pairs, skills,
  equipment, availability, experience) and adds Payoneer, PayPal and
  international bank (IBAN / SWIFT) payouts. **Run it before deploying the
  code that uses it**: until then, saving a profile fails. Existing
  contributors are asked to complete the new questions and accept the
  contributor agreement the next time they sign in.
- `005_cv_uploads.sql` adds the optional CV upload: a `cv_path` column and a
  private `cvs` storage bucket that only the contributor and admins can read.
  A fresh project runs this after `schema.sql`.
- `006_projects.sql` moves projects out of the code into a `projects` table
  edited under Admin -> Projects. Submissions become generic: a `quantity` in
  the project's unit (minutes, hours, items or tasks) instead of clips and
  minutes, with category and file link optional. Admins can record work
  directly for projects that run on a client's platform.

## 2. Configure sign-in

**Authentication -> URL Configuration**

- Site URL: `https://peskaya.com` (or wherever the site is served)
- Redirect URLs: add `https://peskaya.com/user/**` and, for local work,
  `http://localhost:5173/user/**`

**Authentication -> Sign In / Providers -> Email**: leave "Confirm email" on.

**Email sending: do this before inviting contributors.** Supabase's built-in
email sender is for testing only and sends just a few emails per hour. With
dozens of sign-ups in a day, confirmation and password-reset emails will stop
arriving. Under **Authentication -> Emails -> SMTP Settings**, connect a real
sender (Resend, Brevo, Postmark and Amazon SES all have free or cheap tiers),
sending from an address on the company domain.

While editing emails, change the confirmation email's wording to mention
Peskaya so contributors recognise it.

## 3. Environment variables

Locally: copy `client/.env.example` to `client/.env.local` and fill it in.

On Vercel: **Project -> Settings -> Environment Variables**, add the same three
(`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_PORTAL=true`) and
redeploy. Without `VITE_ENABLE_PORTAL=true` the portal routes don't exist in
production.

## 4. Make yourself an admin

Sign up through `/user/login` like a contributor and complete your profile.
Then in the SQL editor:

```sql
update public.profiles
set is_admin = true
where email = 'you@example.com';
```

Sign out and back in; an **Admin** tab appears.

## Adding a project

Admin -> Projects -> **New project**. A project starts as a draft, which only
admins can see; preview it with **View**.

- **Basics**: title, link name (fixed once created), kind of work, where,
  and a summary. While open, the summary is shown on the public Work with
  Peskaya page.
- **The brief**: what contributors need, the checklist shown beside the log
  form, categories (with a name for them, e.g. Scenario) and the
  specification, one `Label: requirement` per line.
- **Work and pay**: the unit work is counted in, the rate per unit (used to
  pre-fill amounts in review), and the payment line contributors read. Untick
  **Contributors log their own work** when the work happens on a client
  platform; you then record it under Review -> Record work.
- **Application questions**: multiple choice, number or free text.
- **Project terms**: **Use standard terms** fills in the usual sections
  (from `docs/contributor-consent.md`). Replace every [bracketed placeholder];
  the project can't open until you do.
- **Who we're looking for**: the language, variety, country, skill and
  equipment the project needs. **Find matching contributors** opens the
  contributor search with those filters.

Set the status to **open** to list it and take applications, and **closed**
when recruiting ends; approved contributors keep access to a closed project.
Every saved change to the terms makes a new version, and approved
contributors must agree again before they log more work. A draft can be
deleted until someone applies.

## Day-to-day

1. **Sign-up** builds the contributor profile: contact details, country of
   residence, languages (with regional variety and level), translation pairs,
   skills, equipment and availability. Contributors accept the contributor
   agreement (contractor status, confidentiality, IP assignment, data
   handling) and consent to us holding the profile. Nothing project-specific.
2. **Finding people**: Admin -> Contributors filters the pool by language,
   variety, level, country, translation pair, skill, equipment and
   availability. Export the result as CSV, or copy the emails to write to
   everyone matching at once.
3. **Applying**: contributors pick an open project from their home page, read
   the brief, answer the project's questions and agree to its terms.
4. **Approving**: applications appear under Admin -> Applications, filtered to
   `applied`. Check the answers, message them on WhatsApp (the number is a
   link), then set the status to `approved`, adding a work folder or platform link
   if the project uses one. Approval is per project; approving someone for one project gives
   them nothing on another.
   - For uploads, create one folder per contributor per project, shared with
     them as editor.
   - Only approved contributors can log work on that project; the database
     enforces it.
5. **Review**: Admin -> Review lists pending work. Check it against the
   spec, then record the quantity accepted, the amount (pre-filled from the
   project's rate) and feedback. The contributor sees this immediately. For
   platform-based projects, use **Record work** at the top of the tab to
   enter accepted work directly.
6. **Pay, monthly**: work counts towards the month you accept it in review,
   and each month is paid by the 15th of the next (`PAYMENT_TERMS` in
   `client/src/data/portal.js`). Amounts are in USD.
   - Admin -> Payments -> **Owed** lists each contributor's unpaid months.
     Closed months have a **Pay** button; the current month is shown but
     can't be paid yet.
   - Kenyan payouts (M-Pesa, Kenyan bank): convert at the Central Bank of
     Kenya mean rate on the day, and send. For M-Pesa, check that the name
     M-Pesa shows matches the registered name they gave before confirming.
   - Everyone else: send USD by Payoneer (free between Payoneer accounts),
     PayPal, or bank transfer to the IBAN / SWIFT details given. Check the
     account name matches the contributor's name.
   - Record the payment: the USD amount, the amount actually sent in KES,
     the rate source, and the M-Pesa code or bank reference. The rate is
     worked out for you. The contributor sees all of it on their statement.

## Data protection notes

- Consent records are append-only and store the exact wording each person saw.
  If you change any consent text in `client/src/data/portal.js`, **bump its
  `version`**: everyone is then asked to agree to the new version.
- The consent wording is still the draft in `docs/contributor-consent.md` and
  should go to the legal reviewer before wide use.
- Account deletion requests: delete the user under **Authentication -> Users**.
  Their profile, consents and submissions go with it. If they have payment
  records, deletion is blocked on purpose: payments are financial records;
  decide with your accountant what to keep.
- Collect only what's in the profile form. Don't add ID-number fields unless
  payment or tax rules require them.
