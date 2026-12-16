import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import WorkSample from "../components/WorkSample";
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { BreadcrumbJsonLd } from '../components/StructuredData';
import usePageMeta from '../lib/usePageMeta';
import { Container, Section, SectionHeading, Eyebrow } from '../components/ui/Layout';
import { SpecTable } from '../components/ui/SpecTable';
import { ButtonLink } from '../components/ui/Button';
import { COMPANY } from '../data/company';
import { SKILLS } from '../data/contributor';
import { PAYMENT_TERMS } from '../data/portal';
import { projectFromRow, deadlineLabel, recruiting } from '../lib/projects';
import { PORTAL_ENABLED, PORTAL_SIGNIN, PORTAL_SIGNUP } from '../lib/portalEnabled';

/**
 * For contributors: who Peskaya is, how the work runs, how people are paid,
 * and one way in (the contributor profile). Projects are listed only while
 * they are actually recruiting; there are no standing "example" listings or
 * past rates.
 */
function useOpenProjects() {
  const [projects, setProjects] = useState([]);
  useEffect(() => {
    if (!PORTAL_ENABLED) return undefined;
    let live = true;
    // Loaded on demand so the public page doesn't ship the Supabase client up front.
    import('../lib/supabase').then(async ({ supabase }) => {
      if (!supabase) return;
      const { data } = await supabase
        .from('projects')
        .select('*')
        .eq('status', 'open')
        .order('created_at', { ascending: false });
      if (live && data) setProjects(data.map(projectFromRow).filter(recruiting));
    });
    return () => {
      live = false;
    };
  }, []);
  return projects;
}

const STEPS = [
  {
    title: 'Create your profile',
    body: 'Tell us where you live, which languages you speak and what work you can do. Add your availability so we can match you to a brief.',
  },
  {
    title: 'Choose a project',
    body: 'Browse open projects and check the requirements and rate before applying. Enable project alerts if you want invitations by email or message.',
  },
  {
    title: 'Qualify',
    body: 'Some projects start with short training or a sample task so you know the guidelines before real work. The brief says whether that step is paid.',
  },
  {
    title: 'Work and get paid',
    body: 'Your work is reviewed against the guidelines, with feedback. Accepted work is paid monthly, and every payment appears on your statement.',
  },
];

const FAQS = [
  {
    q: 'Can I join from any country?',
    a: 'Yes. We recruit for projects in many languages and countries. Most speech and language projects need people who live in the country of their language variety, so tell us where you actually live: we may check, and false locations are removed from the pool.',
  },
  {
    q: 'Do I need experience?',
    a: 'Not for many projects. Training and guidelines are given for each one. Some, such as professional translation or linguistic work, ask for relevant experience, and the brief says so.',
  },
  {
    q: 'How much will I earn?',
    a: 'It depends on the project, the language and the task. The rate is stated in each brief before you agree to anything.',
  },
  {
    q: 'Is this employment?',
    a: `No. You work as an independent contractor to ${COMPANY.legalName}, choosing which projects to join. You agree to a short contributor agreement covering confidentiality and the ownership of project work when you create your profile.`,
  },
  {
    q: 'What happens to my information?',
    a: `We use your profile to assess applications and match you to projects. You can switch invitations on or off in your profile. We do not share it with clients or sell it, and you can ask us to delete it at any time.`,
  },
];

function OpenProject({ project }) {
  return (
    <article className="bg-white border border-ink-200 rounded-lg p-6 md:p-8">
      <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-600 mb-1.5">
        {[project.kind, project.location, project.workload, project.deadline && "Apply by " + deadlineLabel(project.deadline)].filter(Boolean).join(' · ')}
      </div>
      <h3 className="text-xl md:text-2xl font-semibold text-ink-950">{project.title}</h3>
      <p className="mt-4 text-ink-700 leading-relaxed max-w-3xl whitespace-pre-line">{project.summary}</p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {[
          [project.categoriesLabel || 'What it covers', project.categories],
          ['What you need', project.needs],
        ].filter(([, items]) => items.length > 0).map(([title, items]) => (
          <div key={title}>
            <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500 mb-3">{title}</h4>
            <ul className="space-y-2">
              {items.map((item) => (
                <li key={item} className="flex items-start gap-3 text-ink-700">
                  <Check className="text-accent-600 w-4 h-4 shrink-0 mt-1" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-6 text-sm text-ink-600">
        <span className="font-medium text-ink-900">Payment: </span>
        {project.payment}
      </p>
      <div className="mt-6">
        <ButtonLink to={PORTAL_SIGNUP}>
          Create a profile to apply <ArrowRight size={16} />
        </ButtonLink>
      </div>
    </article>
  );
}

export default function JobsPage() {
  const OPEN_PROJECTS = useOpenProjects();
  usePageMeta({
    title: 'Work with Peskaya | Contributors',
    description:
      'Explore paid remote AI projects in transcription, translation, annotation and evaluation. Check rates and requirements before applying.',
    path: '/jobs',
  });

  const join = PORTAL_ENABLED
    ? { to: PORTAL_SIGNUP }
    : { href: `mailto:${COMPANY.email}?subject=Contributor%20registration` };

  const companyRows = [
    { label: 'Company', value: `${COMPANY.legalName}, registered in ${COMPANY.country}` },
    { label: 'Registration number', value: COMPANY.registrationNumber },
    { label: 'Contact', value: COMPANY.email },
    { label: 'Phone', value: COMPANY.phone },
  ];

  return (
    <div className="min-h-screen bg-white">
      <BreadcrumbJsonLd trail={[{ name: 'Work with Peskaya', path: '/jobs' }]} />
      <Navbar />

      <main>
      <section className="market-hero">
        <Container className="market-split">
          <div>
            <Eyebrow>For contributors</Eyebrow>
            <h1>Earn money on AI projects in your language.</h1>
            <p className="market-lede">Transcribe conversations, review translations, label images or compare AI answers. Work remotely and choose the projects that fit your skills.</p>
            <ul className="my-6 space-y-2 text-ink-700">
              {['Free to join and apply', 'Rates shown before you apply', 'Monthly payments for accepted work'].map(item =>
                <li key={item} className="flex items-center gap-2"><Check className="text-accent-600" size={18} />{item}</li>)}
            </ul>
            <div className="flex flex-wrap gap-3">
              <ButtonLink {...join} size="lg">{PORTAL_ENABLED ? "Create your profile" : "Register by email"} <ArrowRight size={18} /></ButtonLink>
              {PORTAL_ENABLED && <ButtonLink to={PORTAL_SIGNIN} variant="secondary" size="lg">Sign in</ButtonLink>}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-ink-600">Project availability varies. Signing up does not guarantee work.</p>
          </div>
          <WorkSample initial={3} />
        </Container>
      </section>

      {OPEN_PROJECTS.length > 0 && (
        <Section size="compact" tone="muted">
          <Container>
            <SectionHeading
              eyebrow="Recruiting now"
              title={OPEN_PROJECTS.length === 1 ? 'Open project' : 'Open projects'}
            />
            <div className="mt-10 space-y-6">
              {OPEN_PROJECTS.map((project) => <OpenProject key={project.slug} project={project} />)}
            </div>
          </Container>
        </Section>
      )}

      <Section>
        <Container>
          <SectionHeading eyebrow="How it works" title="From profile to payment" />
          <ol className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t border-ink-300 pt-6">
                <span className="text-sm font-semibold text-accent-600 tabular-nums">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold text-ink-950">{step.title}</h3>
                <p className="mt-2 text-sm text-ink-600 leading-relaxed">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section tone="muted">
        <Container>
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <SectionHeading
                eyebrow="The work"
                title="What projects involve"
                lede="Each project is one of these, or a mix. Your profile tells us which you can do."
              />
            </div>
            <ul className="lg:col-span-7 grid sm:grid-cols-2 gap-x-8 gap-y-3 lg:pt-2">
              {SKILLS.filter(skill => skill.id !== 'audio_recording').map((skill) => (
                <li key={skill.id} className="flex items-start gap-2.5 text-ink-700">
                  <span className="mt-2 h-1 w-1 rounded-full bg-accent-600 shrink-0" />
                  {skill.label}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <SectionHeading eyebrow="Payment" title="How you are paid" />
            </div>
            <div className="lg:col-span-7 border-t border-ink-200">
              <SpecTable
                rows={[
                  { label: 'Schedule', value: `Monthly. Work accepted in a month is paid by the ${PAYMENT_TERMS.payDay}th of the next.` },
                  { label: 'Currency', value: 'US dollars. Payments to M-Pesa and Kenyan bank accounts are converted to shillings at the Central Bank of Kenya rate.' },
                  { label: 'Methods', value: `${PAYMENT_TERMS.methods}, depending on your country.` },
                  { label: 'Fees', value: 'We pay the fee for sending. Your bank or provider may charge its own fee to receive or convert.' },
                  { label: 'Minimum', value: `International bank transfers are sent once your balance reaches US$${PAYMENT_TERMS.bankTransferMinimum}; smaller balances carry over. Other methods have no minimum.` },
                  { label: 'Rates', value: 'Stated in each project brief before you agree to take part.' },
                  { label: 'Records', value: 'See reviews under Submissions and your monthly statements under Payments.' },
                ]}
              />
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="muted">
        <Container>
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <SectionHeading eyebrow="Who you are working with" title={COMPANY.legalName} />
              <p className="mt-6 text-ink-600 leading-relaxed">
                A private limited company registered in {COMPANY.country}, based in{' '}
                {COMPANY.city}. Registration and contract details are on the{' '}
                <Link to="/company" className="text-accent-700 hover:underline">company page</Link>.
              </p>
              <div className="mt-8 flex gap-3 rounded-md border border-ink-200 bg-white p-4">
                <ShieldCheck size={20} className="mt-0.5 shrink-0 text-signal-success" aria-hidden="true" />
                <p className="text-sm text-ink-700 leading-relaxed">
                  We never charge a fee to join, apply, train or get paid, and we never
                  ask for passwords. If anyone asks you to pay to work with Peskaya, it is
                  not us: report it to {COMPANY.email}.
                </p>
              </div>
            </div>
            <div className="lg:col-span-7 border-t border-ink-200">
              <SpecTable rows={companyRows} />
            </div>
          </div>
        </Container>
      </Section>

      <Section>
        <Container>
          <SectionHeading eyebrow="Questions" title="Before you sign up" />
          <dl className="mt-10 grid md:grid-cols-2 gap-x-12 gap-y-8">
            {FAQS.map((item) => (
              <div key={item.q} className="border-t border-ink-200 pt-5">
                <dt className="font-semibold text-ink-950">{item.q}</dt>
                <dd className="mt-2 text-sm text-ink-600 leading-relaxed">
                  {item.a}
                  {item.q.startsWith('What happens') && (
                    <> <Link to="/privacy" className="text-accent-700 hover:underline">Privacy policy</Link>.</>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </Section>

      <Section tone="dark" size="compact">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold text-white">{PORTAL_ENABLED ? "Create your contributor profile" : "Interested in contributing?"}</h2>
              <p className="mt-3 text-ink-300">{PORTAL_ENABLED ? "Choose whether to receive project alerts. You can update your details at any time." : "Email us your languages, country and the kind of work you’re interested in."}</p>
            </div>
            <ButtonLink {...join} variant="onDark" className="shrink-0">
              {PORTAL_ENABLED ? "Get started" : "Register by email"} <ArrowRight size={16} />
            </ButtonLink>
          </div>
        </Container>
      </Section>

      </main>
      <Footer />
    </div>
  );
}
