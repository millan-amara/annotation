# Peskaya contributor portal review

This review covers the forms, matching logic, payment calculations, consent records and project editor in the repository. Actual project questions, rates, notices and client instructions live in Supabase. Review each live brief separately. The recommendations below assume that Peskaya recruits for multiple languages, supports both external platforms and manually logged work, and records transfers made outside the portal.

## What a contributor needs to provide

| Stage | Keep | Simplify or reconsider |
| --- | --- | --- |
| Account | Email, password, verification and password reset | Keep the sign-in email separate from the payment email. No need to collect another contact email. |
| Contact | Name and country. The phone supports the documented WhatsApp approval workflow and can prefill M-Pesa. | City is no longer collected. If email alone is a viable recruiting channel, ask for a phone when a project needs it. |
| Languages | Language and proficiency. Region and accent help distinguish speech varieties. Translation directions matter for translation work. | Clarify that language region means the variety spoken, not residence. Keep region and accent optional. Only show language pairs when someone translates. |
| Work | Skills and weekly availability feed real roster filters. Equipment is useful for recording projects. | Keep equipment optional. Use project questions for exact device or recording requirements. |
| Background | Experience, portfolio and CV are useful when screening specialist roles. | All three are optional. One example of work can be enough. Move these to profile editing if sign-up is too long. Referral source is the first field to retire if nobody measures recruitment channels. Time zone is inferred, not a separate question. |
| Agreement and alerts | Keep the account agreement, roster consent, optional project alerts and project-specific terms distinct. Retain the versioned consent history. | Explain how application updates differ from optional invitations. The roster wording overlaps with the alert choice. Review wording and version changes together. |
| Application | Ask only questions that change eligibility, assignment or delivery. Keep the per-project decision, date and work link. | Avoid asking for languages, equipment and availability twice. Show the relevant profile details to the reviewer. Ask again only for project-specific commitments. |
| Work log | Project, quantity and unit. Category when configured. Optional evidence link and reviewer note. | Keep a single eligible project preselected. For platform work use the admin record form. Clarify in the brief where files go and what each log represents. |
| Review | Outcome, accepted units, earned amount and feedback. Preserve partial acceptance and corrections. | A short reason for partial or rejected work helps contributors improve. A reviewed entry should identify the project and batch when someone asks for help. |
| Payout setup | Show only the selected method. M-Pesa needs the registered name and number. PayPal and Payoneer use the account email and name. Bank transfers need country, bank, holder and the relevant routing and account details. | Avoid asking for both an IBAN and local number when one works. Keep branch conditional on provider needs. Ask for payment information after acceptance. Never request a provider password or PIN. |
| Payment record | Contributor, pay period, USD amount, actual currency and amount when converted, rate source, reference, date and optional note. | Keep USD earnings distinct from local settlement. Provide a reference whenever the provider supplies one. Show the full destination only when preparing a transfer. |

## Admin decisions

Keep all five sections. Contributors finds people across the roster. Projects defines work. Applications decides who can join. Review checks delivered work. Payments reconciles outstanding amounts. Combining applications with reviews would mix decisions about people and decisions about their work.

Keep the summary, brief, specification and checklist only when they serve distinct purposes. Put eligibility and scope in the public summary, delivery requirements in the brief, measurable acceptance criteria in the specification and short final checks in the checklist. The numeric rate pre-fills review amounts. The written payment description explains exceptions. Check they agree before opening a project. Matching filters help admins search and do not restrict who can apply.

### Before opening each project

- State the expected effort, deadline and time zone when applicable, unit, rate, acceptance criteria, delivery location and review turnaround. Specify whether corrections are allowed and where to ask about a decision. These can live in the existing brief and specification.
- Confirm that application questions affect a real decision, terms have no placeholders and the work link is appropriate for that contributor.
- Check the project alert recipient count before outreach. CSV contains the full internal roster selection, including people with alerts off. Use the opt-in copy action for invitations.

### Remaining operational gaps

1. A changed application status is visible in the portal. The reviewed code does not automatically email that decision. Keep the manual contact step explicit until delivery and failure handling are implemented.
2. Add a correction trail for changes to reviewed or paid work. Record the reviewer, previous values, reason and time. Protect monthly reconciliation against simultaneous entries in the database. Browser checks alone cannot enforce this.
3. Check the stated retention period against actual deletion and storage procedures, including CV files, exports and payment records. The repository marks the consent wording as a draft. This review does not establish legal compliance.
4. If support volume grows, link a payment or work entry to a prefilled support request. Existing support email is sufficient for a small queue. Avoid adding a chat system or another dashboard until there is a demonstrated need.
