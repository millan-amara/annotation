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

- `007_project_planning.sql` adds workload, instructions, a contributor target
  and an application deadline. Run this once after 006 for an existing
  database before deploying the editor. The fresh schema includes it.
  The application trigger uses Nairobi time and checks new applications
  and reapplications, including from a tab left open past the deadline.

- `008_bank_transfer_details.sql` adds optional routing, address and intermediary bank fields to payout records. Apply before deploying the updated payment form.

- `009_project_managers.sql` adds project managers. An admin assigns them
  under Admin, Team. On their assigned projects they can decide
  applications, read applicants' profiles and CVs, review work and record
  hours; amounts are worked out from the project rate. They can't edit
  projects or see payout details, payments or other projects. Staff can use
  the management pages without contributor onboarding. Until this runs the
  Team tab shows a notice and nobody is a manager.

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

Under **Admin > Projects > New project**, choose a template, start from
scratch or duplicate an existing project. A duplicate gets a new link and
starts in draft with no deadline, headcount target, applications or work.
Review any project-specific names, questions or dates copied in the text.

1. **Project details**. Enter a title to save a private draft. Check the
   generated link before saving because it becomes permanent. Describe
   eligibility and requirements. Workload, application deadline and target
   headcount are optional. The target tracks approvals and does not cap
   applications. The public listing shows the summary and requirements.
2. **Work and payment**. Choose a unit and enter the USD rate to generate
   payment wording and prefill review amounts. For variable pay enter a
   custom description. Check custom wording when changing the rate.
   Choose who records work. Expand the optional panels for instructions,
   specifications, application questions, categories and submission checks.
3. **Review and publish**. Use **Preview** at any stage to try the application
   without submitting it. Check the template wording against the actual
   collection, recipients, data use and payment arrangements. Replace
   bracketed text and confirm the review before publishing. Saved changes
   to terms create a new version requiring renewed agreement.

In the project list, **Find contributors** saves the recruitment filters
and opens the roster. Filters do not restrict applications. The deadline
ends recruitment at the end of the selected Nairobi day. Approved people
can still log work. **Close project** ends both recruitment and new
contributor submissions. Use **Edit** to reopen a project or extend its
deadline. Only unused drafts can be deleted.

## Day-to-day

1. **Sign-up** builds the contributor profile: contact details, country of
   residence, languages (with regional variety and level), translation pairs,
   skills, equipment and availability. Contributors accept the contributor
   agreement (contractor status, confidentiality, IP assignment, data
   handling) and consent to us holding the profile. Nothing project-specific.
2. **Finding people**: Admin -> Contributors filters the pool by language,
   variety, level, country, translation pair, skill, equipment and
   availability. Export the full result as CSV for internal use. For new
   project alerts use **Copy alert emails** and BCC. This includes only
   complete profiles with a current opt-in. Contributors can change the
   preference under Profile. Refresh the roster before each outreach.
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
   - Admin -> Payments -> **Outstanding balances** lists unpaid months.
     **Record transfer** fills in the contributor, month and amount for
     balances marked due. This never sends money. Check the selected
     destination and transfer funds through the provider before saving.
     For one transfer covering multiple months, record each month's share
     separately with the same reference. If the remaining balance drops
     below the bank minimum, select that carried month manually and confirm
     it was included in the transfer. Do not repeat the full amount per month.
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
