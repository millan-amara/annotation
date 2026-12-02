import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { BreadcrumbJsonLd } from '../components/StructuredData';
import Footer from '../components/Footer';
import usePageMeta from '../lib/usePageMeta';
import { X, Check, ArrowRight, ChevronRight } from 'lucide-react';
import { Container, Section, SectionHeading, Eyebrow } from '../components/ui/Layout';
import { SpecTable } from '../components/ui/SpecTable';
import { ButtonLink } from '../components/ui/Button';
import { PROJECTS } from '../data/portal';
import { PORTAL_ENABLED, PORTAL_SIGNIN, PORTAL_SIGNUP } from '../lib/portalEnabled';

// Projects contributors can sign up for today, through the contributor portal.
const OPEN_PROJECTS = PORTAL_ENABLED ? PROJECTS.filter((p) => p.open) : [];


const JobsPage = () => {
  usePageMeta({
    title: 'Contributor Projects | Peskaya',
    description:
      'Remote project work in data collection, annotation and transcription. Review each project’s location, requirements, duration and rate before registering.',
    path: '/jobs',
  });

  const jobs = [
    {
      id: 6,
      title: "Grading & Annotation Data project",
      type: "Annotation",
      location: "Remote",
      languages: [
        "English (Australia) · en_AU",
        "Finnish (Finland) · fi_FI",
        "Spanish (Mexico) · es_MX",
        "French (Canada) · fr_CA",
        "Hebrew (Israel) · he_IL",
        "Hindi (India - Devanagari) · hi_IN",
        "Hindi (Latin / Hinglish) · hi_Latn",
        "Japanese (Japan) · ja_JP",
        "Korean (South Korea) · ko_KR",
        "Malay (Malaysia) · ms_MY",
        "Polish (Poland) · pl_PL",
        "Russian (Russia) · ru_RU",
        "Thai (Thailand) · th_TH",
        "Chinese (Simplified, Mainland China) · zh_CN",
        "Norwegian (Norway) · no_NO",
        "Danish (Denmark) · da_DK",
        "English (United States) · en_US",
        "English (United Kingdom) · en_GB",
        "French (France) · fr_FR",
        "Spanish (Spain) · es_ES",
        "German (Germany) · de_DE",
        "Swahili (East Africa) · sw_KE",
        "Italian (Italy) · it_IT",
        "Portuguese (Brazil) · pt_BR",
        "Arabic (Modern Standard) · ar",
        "Dutch (Netherlands) · nl_NL"
      ],
      compensation: "$10-24/hour",
      duration: "Long-term",
      requirements: [
        "Minimum availability of 20-30 hours per week",
        "Complete a few paid tests",
        "Be physically based in the desired country",
      ],
      description: "Grade and annotate data according to the project guidelines. Language availability varies by project.",
      applyLink: "https://forms.gle/xt56bQydaCDEmkpE6"
    },
    {
      id: 7,
      title: "Transcription x Segmentation",
      type: "Audio Annotation",
      location: "Remote",
      languages: [
        "Arabic",
        "Czech",
        "Danish",
        "Dutch",
        "English",
        "Finnish",
        "French",
        "German",
        "Hindi",
        "Indonesian",
        "Italian",
        "Japanese",
        "Mandarin Chinese (Simplified)",
        "Norwegian",
        "Polish",
        "Portuguese",
        "Romanian",
        "Russian",
        "Spanish",
        "Swahili",
        "Swedish",
        "Thai",
        "Turkish",
        "Hungarian",
        "Korean",
        "Vietnamese"
      ],
      compensation: "$10-24/hour",
      duration: "Long-term",
      requirements: [
        "Minimum availability of 20-30 hours per week",
      ],
      description: "Transcribe and segment audio according to the project instructions. Language requirements vary by project.",
      applyLink: "https://forms.gle/Tx8jhgbZuCpsKsN79"
    },
    {
      id: 5,
      title: "Restaurant Menu Image Collection",
      type: "Data Collection",
      location: "Remote",
      countries: ["Arabic", "German", "Russian", "French", "Spanish", "Italian", "Indonesian"],
      compensation: "$12-18/hour",
      duration: "Ongoing",
      requirements: [
        "Quality photos of restaurant menus",
        "Use of smartphone camera",
        "Follow submission guidelines",
      ],
      description: "Photograph restaurant menus in the listed languages, following the capture and submission guidelines.",
      applyLink: "https://forms.gle/nUN9FeXGgiZWQMDy5"
    },
    {
      id: 2,
      title: "Data Annotation Specialist",
      type: "Annotation",
      location: "Remote",
      countries: ["Global", "English Required"],
      compensation: "$12-18/hour",
      duration: "Contract",
      requirements: [
        "Fluent in English (written and spoken)",
        "Strong attention to detail",
        "Reliable internet connection",
        "Available 15+ hours per week"
      ],
      description: "Label image, text or audio data according to the task guidelines for each project.",
      applyLink: "https://forms.gle/aypcdEJLNAmzi2RP9"
    },
    {
      id: 4,
      title: "Object & Product Image Collection",
      type: "Data Collection",
      location: "Remote",
      countries: ["Global"],
      compensation: "$30 per task",
      duration: "Project-based",
      requirements: [
        "Smartphone with a good camera",
        "Willingness to follow a framing and lighting specification",
        "Access to the object categories requested for the batch",
        "Submit within the agreed window"
      ],
      description: "Photograph everyday objects (toys, furniture, utensils, footwear, bags and similar categories) to the framing, lighting and metadata specification. No people are photographed and no personal data is collected.",
      applyLink: "https://forms.gle/TVL776c9M1VtWE1k7"
    }
  ];

  const [selectedJob, setSelectedJob] = useState(null);

  const JobRow = ({ job }) => {
    const list = job.countries ?? job.languages ?? [];
    const coverage = list.length
      ? list[0] + (list.length > 1 ? ` +${list.length - 1} more` : '')
      : job.location;

    return (
      <button
        type="button"
        onClick={() => setSelectedJob(job)}
        className="w-full text-left p-6 bg-white hover:bg-ink-50 transition-colors grid md:grid-cols-12 gap-4 md:gap-6 md:items-center group"
      >
        <div className="md:col-span-5">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-600 mb-1.5">
            {job.type}
          </div>
          <h3 className="text-lg font-semibold text-ink-950 leading-snug">{job.title}</h3>
        </div>
        <div className="md:col-span-3 text-sm text-ink-600">{coverage}</div>
        <div className="md:col-span-2 text-sm text-ink-600 tabular-nums">
          {job.compensation}
        </div>
        <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-3 text-sm text-ink-600">
          <span>{job.duration}</span>
          <ChevronRight
            size={18}
            className="text-ink-400 group-hover:text-accent-600 transition-colors shrink-0"
          />
        </div>
      </button>
    );
  };

  const JobDetailModal = ({ job, onClose }) => {
    useEffect(() => {
      const onKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
      };
      document.addEventListener('keydown', onKeyDown);
      // Stop the page behind the dialog scrolling with it.
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.removeEventListener('keydown', onKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }, [onClose]);

    return (
    <div
      className="fixed inset-0 bg-ink-950/60 z-50 flex items-start md:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={job.title}
    >
      <div
        className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-ink-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-ink-200 px-8 py-6 flex items-start justify-between gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-600 mb-2">
              {job.type}
            </div>
            <h2 className="text-2xl md:text-3xl font-semibold text-ink-950">{job.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-ink-400 hover:text-ink-700 transition-colors shrink-0"
          >
            <X size={24} />
          </button>
        </div>

        <div className="px-8 py-8 space-y-10">
          <p className="text-lg text-ink-700 leading-relaxed">{job.description}</p>

          <SpecTable
            rows={[
              { label: 'Location', value: job.location },
              { label: 'Compensation', value: job.compensation },
              { label: 'Duration', value: job.duration },
            ]}
          />

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500 mb-4">
              Available in
            </h3>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {(job.countries ?? job.languages ?? []).map((item, idx) => (
                <span key={idx} className="text-sm text-ink-700">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500 mb-4">
              Requirements
            </h3>
            <ul className="space-y-3">
              {job.requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <Check className="text-accent-600 w-4 h-4 shrink-0 mt-1" />
                  <span className="text-ink-700 leading-relaxed">{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 border-t border-ink-200">
            <ButtonLink
              href={job.applyLink}
              size="lg"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 w-full sm:w-auto"
            >
              Register interest
              <ArrowRight size={18} />
            </ButtonLink>
            <p className="text-sm text-ink-500 mt-4">
              Registering adds your details to the contributor roster; it does not apply you
              to an active project. There is no fee to register.
            </p>
          </div>
        </div>
      </div>
    </div>
    );
  };

  return (
    <div className="min-h-screen bg-white">

      <BreadcrumbJsonLd trail={[{ name: 'Work we staff for', path: '/jobs' }]} />

      <Navbar />

      {/* Hero */}
      <Section size="hero" tone="dark">
        <Container>
          <div className="max-w-3xl">
            <Eyebrow tone="dark">For contributors</Eyebrow>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold leading-[1.05] text-white">
              Project-based work
            </h1>
            <p className="mt-8 text-xl text-ink-300 leading-relaxed">
              Peskaya engages contributors for data collection, annotation and transcription
              projects. Review each listing’s requirements and rate before registering. We
              never charge a fee to apply.
            </p>
            <p className="mt-6 text-ink-400 leading-relaxed border-l-2 border-accent-300 pl-5">
              {OPEN_PROJECTS.length > 0
                ? 'An active project is listed below. Other listings describe work we may staff; availability changes, and past rates are not current offers.'
                : 'No specific project is taking applications right now. Listings below describe work we may staff. Rates shown are from past projects, not current offers.'}
            </p>
          </div>
        </Container>
      </Section>

      {/* Open projects, signed up for through the contributor portal */}
      {OPEN_PROJECTS.length > 0 && (
        <Section size="compact" tone="muted">
          <Container>
            <SectionHeading
              eyebrow="Open project"
              title="Currently accepting applications"
              lede="Create a contributor account to review the project and apply."
            />
            <div className="mt-10 space-y-6">
              {OPEN_PROJECTS.map((project) => (
                <article key={project.slug} className="bg-white border border-ink-200 rounded-lg p-6 md:p-8">
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-600 mb-1.5">
                    {[project.kind, project.location].filter(Boolean).join(" · ")}
                  </div>
                  <h3 className="text-xl md:text-2xl font-semibold text-ink-950">{project.title}</h3>
                  <p className="mt-4 text-ink-700 leading-relaxed max-w-3xl">{project.summary}</p>

                  <div className="mt-6 grid gap-6 md:grid-cols-2">
                    <div>
                      <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500 mb-3">
                        What you film
                      </h4>
                      <ul className="space-y-2">
                        {project.categories.map((category) => (
                          <li key={category} className="flex items-start gap-3 text-ink-700">
                            <Check className="text-accent-600 w-4 h-4 shrink-0 mt-1" />
                            {category}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500 mb-3">
                        What you need
                      </h4>
                      <ul className="space-y-2">
                        {project.needs.map((item) => (
                          <li key={item} className="flex items-start gap-3 text-ink-700">
                            <Check className="text-accent-600 w-4 h-4 shrink-0 mt-1" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="mt-6 text-sm text-ink-600">
                    <span className="font-medium text-ink-900">Payment: </span>
                    {project.payment}
                  </p>

                  <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
                    <ButtonLink to={PORTAL_SIGNUP} size="lg">
                      Create a contributor account
                      <ArrowRight size={18} />
                    </ButtonLink>
                    <ButtonLink to={PORTAL_SIGNIN} variant="secondary" size="lg">
                      Sign in
                    </ButtonLink>
                  </div>
                  <p className="text-sm text-ink-500 mt-4">
                    We never charge a fee at any stage. If anyone asks you to pay to join,
                    it is not us.
                  </p>
                </article>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* Roles */}
      <Section>
        <Container>
          <SectionHeading
            title="Other project types"
            lede="These listings describe work Peskaya has recruited for. Availability varies by project."
          />

          <div className="mt-10 border border-ink-200 rounded-lg divide-y divide-ink-200 overflow-hidden">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </div>
        </Container>
      </Section>

      {/* General application */}
      <Section tone="muted" size="compact">
        <Container>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <SectionHeading
              title="Register for future projects"
              lede="Tell us your languages and country. We may contact you when a project matches your profile."
              className="mb-0"
            />
            <ButtonLink
              href="https://forms.gle/TVL776c9M1VtWE1k7"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              Register interest
              <ArrowRight size={16} />
            </ButtonLink>
          </div>
        </Container>
      </Section>

      {/* Footer */}
      <Footer />

      {/* Job Detail Modal */}
      {selectedJob && (
        <JobDetailModal job={selectedJob} onClose={() => setSelectedJob(null)} />
      )}
    </div>
  );
};

export default JobsPage;
