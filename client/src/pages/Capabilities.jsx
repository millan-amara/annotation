import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import { BreadcrumbJsonLd } from '../components/StructuredData';
import Footer from '../components/Footer';
import usePageMeta from '../lib/usePageMeta';
import {
  COMPLIANCE,
  COMPANY,
  ACCEPTANCE,
  LOCALES_DELIVERED,
} from '../data/company';
import { Container, Section, SectionHeading, Eyebrow } from '../components/ui/Layout';
import { ProcessFlow, QualityGate } from '../components/ui/ProcessFlow';
import { ButtonLink } from '../components/ui/Button';
import {
  Image,
  Mic,
  Languages,
  Scale,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';


const CapabilitiesPage = () => {
  usePageMeta({
    title: 'Data Collection & Annotation Services | Peskaya',
    description:
      "Explore Peskaya's data collection and annotation services, task types, language coverage, delivery process and quality checks.",
    path: '/capabilities',
  });

  const [expandedFaq, setExpandedFaq] = useState(null);

  const dataModalities = [
    {
      icon: Mic,
      title: "Speech data",
      description: "Recording, transcription, segmentation, alignment and phonetic transcription.",
      capabilities: [
        "Scripted and conversational speech recording",
        "Audio transcription",
        "Segmentation and time alignment",
        "Speaker segmentation",
        "IPA-level phonetic transcription"
      ]
    },
    {
      icon: Languages,
      title: "Text and translation",
      description: "Translation, text annotation and written data, by native speakers.",
      capabilities: [
        "Translation and translation review",
        "Text annotation and classification",
        "Prompt and response writing"
      ]
    },
    {
      icon: Scale,
      title: "Model evaluation",
      description: "Human judgement on model output, against your rubric.",
      capabilities: [
        "Preference ranking (RLHF)",
        "Rubric-based grading",
        "Search and relevance evaluation",
        "Content moderation and policy classification"
      ]
    },
    {
      icon: Image,
      title: "Image and video",
      description: "Object and product image collection, plus image and video annotation to a project specification.",
      capabilities: [
        "Object and product image collection",
        "Image annotation",
        "Video annotation and segmentation",
        "Framing, lighting and metadata requirements"
      ]
    }
  ];

  const workflowSteps = [
    {
      title: "Scoping",
      description: "Share the task, locale, volume and timing. We confirm whether we can staff the work.",
    },
    {
      title: "Recruitment",
      description: "We recruit, contract and brief contributors for the project.",
    },
    {
      title: "Delivery",
      description: "Contributors work to the agreed task guidelines and project specification.",
    },
    {
      title: "Review",
      description: "We check batches against the specification and rework anything that misses it.",
    },
  ];

  const qualitySteps = [
    {
      step: "01",
      metric: "Contributor training",
      description: "Contributors are trained and briefed on the project guidelines before starting work."
    },
    {
      step: "02",
      metric: "In-flight sampling",
      description: "Spot checks during the work help identify issues before the final batch review."
    },
    {
      step: "03",
      metric: "Peer review",
      description: "A second contributor reviews sampled work, with disagreements raised to the project lead."
    },
    {
      step: "04",
      metric: "Final pass",
      description: "We check the batch against your specification and rework anything that misses it before delivery."
    }
  ];

  const faqs = [
    {
      question: "Which languages can you staff?",
      answer: "We recruit by locale: native speakers of the required variety who live in that country. The founder's delivery record covers English (US, UK, CA, AU, IN), Spanish, French, German, Swahili and Hausa. For any other locale we check recruitment first and confirm availability, volume and timing before agreeing to a project."
    },
    {
      question: "Who employs the contributors?",
      answer: "Peskaya recruits, contracts and pays contributors directly, and provides day-to-day project support. Contributors sign confidentiality and IP assignment terms before accessing project data."
    },
    {
      question: "What happens if a batch does not meet spec?",
      answer: ACCEPTANCE.qaGate + ' ' + ACCEPTANCE.selection
    },
    {
      question: "How do you ensure data quality?",
      answer: "Contributors are trained on the project guidelines. Work is spot-checked, peer-reviewed and checked against the specification before delivery. We rework batches that miss the agreed criteria."
    },
    {
      question: "What's your typical project timeline?",
      answer: "A focused batch may take days; a larger programme can take up to two months. Timing depends on volume and how quickly contributors can be recruited for the locale. We agree a timeline during scoping."
    },
    {
      question: "Do you handle personal data?",
      answer: `Yes, under documented consent. ${COMPLIANCE.gdpr} ${COMPLIANCE.kenya} ${COMPLIANCE.contracts} ${COMPLIANCE.notCertified} If your project requires a certification we do not hold, we will tell you rather than take the work.`
    },
    {
      question: "How large a project can you take on?",
      answer: "Capacity is confirmed for each project during scoping. We tell you how many contributors we can recruit for the locale, and by when, before you commit volume."
    },
    {
      question: "What data formats do you deliver?",
      answer: "Output formats and schemas are agreed during scoping. Include your delivery requirements with the project brief so we can confirm they fit the work."
    }
  ];

  return (
    <div className="min-h-screen bg-white">

      <BreadcrumbJsonLd trail={[{ name: 'Capabilities', path: '/capabilities' }]} />

      <Navbar />

      {/* Hero Section */}
      <Section size="hero" tone="dark">
        <Container>
          <div className="max-w-3xl">
            <Eyebrow tone="dark">Capabilities</Eyebrow>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold mb-8 leading-[1.05]">
              Data collection and annotation
            </h1>
            <p className="text-xl text-ink-300 mb-8 leading-relaxed max-w-2xl">
              Task coverage, language recruitment, project workflow and quality checks.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <ButtonLink to="/contact" size="lg">
                Discuss a project
                <ArrowRight size={18} />
              </ButtonLink>
              <ButtonLink href="#workflow" variant="ghostOnDark" size="lg">
                How we work
              </ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      {/* Data modalities */}
      <Section id="data-types" tone="muted">
        <Container>
          <SectionHeading
            eyebrow="Data types"
            title="What we collect and annotate"
            lede="Tasks are scoped against the project brief and delivery requirements."
          />

          <div className="mt-12 divide-y divide-ink-300 border-t border-ink-300">
            {dataModalities.map((modality, idx) => {
              const Icon = modality.icon;
              return (
                <div
                  key={idx}
                  className="py-10 grid md:grid-cols-12 gap-6 md:gap-10"
                >
                  <div className="md:col-span-5">
                    <div className="flex items-center gap-3 mb-3">
                      <Icon size={20} className="text-accent-600 shrink-0" />
                      <h3 className="text-lg font-semibold text-ink-950">
                        {modality.title}
                      </h3>
                    </div>
                    <p className="text-ink-600 leading-relaxed">
                      {modality.description}
                    </p>
                  </div>
                  <div className="md:col-span-7 grid sm:grid-cols-2 gap-x-8 gap-y-2.5 md:pt-1">
                    {modality.capabilities.map((cap, capIdx) => (
                      <div key={capIdx} className="flex items-start gap-2.5">
                        <span className="text-accent-600 mt-2 h-1 w-1 rounded-full bg-accent-600 shrink-0" />
                        <span className="text-ink-700 text-sm leading-relaxed">{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Languages */}
      <Section id="languages" tone="accent">
        <Container>
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-6">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-200 mb-4">
                Languages
              </div>
              <h2 className="text-3xl md:text-4xl font-semibold mb-6">
                Recruited by locale
              </h2>
              <p className="text-lg text-accent-100 leading-relaxed">
                Speech and language projects are staffed with native speakers of the exact
                variety required (Spanish from Spain, Spanish from Mexico) who live in that
                country. We recruit through our contributor network, check language and
                location, and train people on your guidelines before work starts.
              </p>
              <p className="mt-6 text-accent-100 leading-relaxed">
                Send us the locale list and expected volume. We confirm what we can staff,
                and by when, before you commit.
              </p>
              <div className="mt-8">
                <ButtonLink to="/contact" variant="onDark">
                  Ask about a locale
                  <ArrowRight size={16} />
                </ButtonLink>
              </div>
            </div>
            <div className="lg:col-span-6 lg:pt-10">
              <div className="border-t border-white/25 pt-6">
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-200 mb-3">
                  Previously delivered in
                </div>
                <p className="text-white leading-relaxed">{LOCALES_DELIVERED.join(' · ')}</p>
                <p className="mt-3 text-sm text-accent-200">
                  From the founder's delivery record. Other locales are confirmed project by project.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Process */}
      <Section id="workflow">
        <Container>
          <SectionHeading
            eyebrow="Process"
            title="How a project runs"
            lede="Four steps from scoping through review."
          />
          <div className="mt-14">
            <ProcessFlow steps={workflowSteps} />
          </div>
        </Container>
      </Section>

      {/* Quality */}
      <Section id="quality" tone="dark">
        <Container>
          <SectionHeading
            tone="dark"
            eyebrow="Quality"
            title="How quality is controlled"
            lede="Training, spot checks, peer review and a final specification check."
          />

          <div className="mt-14">
            <QualityGate
              steps={qualitySteps.map((item) => ({
                title: item.metric,
                description: item.description,
              }))}
              outcome="We rework anything that misses the agreed specification before delivery."
            />
          </div>

          <p className="max-w-3xl mt-12 text-ink-400 leading-relaxed">
            We only take work we can staff to the required standard. If we cannot recruit
            the locale, meet the volume or meet the deadline, we say so during scoping.
          </p>
        </Container>
      </Section>

      {/* FAQ */}
      <Section id="faq">
        <Container width="narrow">
          <SectionHeading
            eyebrow="Questions"
            title="Frequently asked"
            lede="The things buyers ask before scoping a project."
          />

          <div className="mt-12 border-t border-ink-200">
            {faqs.map((faq, idx) => {
              const isOpen = expandedFaq === idx;
              return (
                <div key={idx} className="border-b border-ink-200">
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-start justify-between gap-6 text-left group"
                  >
                    <span className="font-display text-lg font-semibold text-ink-950 group-hover:text-accent-600 transition-colors">
                      {faq.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="text-accent-600 shrink-0 mt-1" size={20} />
                    ) : (
                      <ChevronDown className="text-ink-400 shrink-0 mt-1" size={20} />
                    )}
                  </button>
                  {isOpen && (
                    <div className="pb-6 pr-10 text-ink-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Contact */}
      <Section id="contact" tone="accent">
        <Container>
          <div className="grid md:grid-cols-12 gap-10 md:items-end">
            <div className="md:col-span-7">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-200 mb-4">
                Next step
              </div>
              <h2 className="text-3xl md:text-4xl font-semibold mb-4">
                Share a locale and expected volume
              </h2>
              <p className="text-lg text-accent-100 leading-relaxed">
                We review the requirements and confirm whether we can staff the work.
                Contact us with the task, locale and timing.
              </p>
            </div>
            <div className="md:col-span-5 flex flex-wrap gap-3 md:justify-end">
              <ButtonLink to="/contact" variant="onDark" size="lg">
                Discuss a project
                <ArrowRight size={18} />
              </ButtonLink>
              <ButtonLink
                href={'mailto:' + COMPANY.email}
                variant="ghostOnDark"
                size="lg"
              >
                Email us
              </ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default CapabilitiesPage;
