import React from 'react';
import { ArrowRight, AudioLines, Camera, Check, FileText, Languages, Scale } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroSignal from '../components/HeroSignal';
import usePageMeta from '../lib/usePageMeta';
import { CASE_STUDIES, COMPANY, LOCALES_DELIVERED, PROVENANCE, TRACK_RECORD } from '../data/company';
import { Container } from '../components/ui/Layout';
import { ButtonLink } from '../components/ui/Button';

/**
 * Partner homepage. Written for someone at a data company who has never heard
 * of Peskaya: what we do, who we are as a legal entity, how an engagement
 * runs, and what the record behind it is. Plain statements, each one
 * evidenceable (see data/company.js); no slogans and no headline capacity
 * figures.
 */

const services = [
  { icon: AudioLines, title: 'Speech data', tasks: 'Scripted and conversational recording · transcription · segmentation and time alignment · phonetic (IPA) transcription' },
  { icon: Languages, title: 'Text and translation', tasks: 'Translation and translation review · text annotation · prompt and response writing' },
  { icon: Scale, title: 'Model evaluation', tasks: 'Preference ranking · rubric-based rating · search relevance · content moderation' },
  { icon: Camera, title: 'Image and video', tasks: 'Object and product image collection · image annotation · video annotation' },
];

const engagement = [
  ['Scope', 'Locale, volume, specification and timeline, under NDA. If we cannot staff it, we say so here.'],
  ['Pilot', 'A paid pilot batch shows the quality before you commit volume.'],
  ['Recruit and train', 'Contributors of the required variety are contracted directly by us and trained on your guidelines.'],
  ['Deliver and review', 'Each batch is checked against your specification before handoff. Misses are reworked on our side.'],
];

const facts = [
  ['Registered company', `${COMPANY.legalName}, ${COMPANY.country} · ${COMPANY.registrationNumber}`],
  ['Contracting', 'We sign your MSA, NDA and data processing agreement'],
  ['Invoicing', 'USD or EUR, by international bank transfer'],
  ['Contributors', 'Contracted directly, under confidentiality and IP assignment'],
];

const summaries = {
  Speech: 'Transcription, segmentation and phonetic work across multiple locales.',
  Vision: 'Object and product imagery collected to a defined framing and metadata brief.',
  'Text & safety': 'Preference ranking, response authoring and content review.',
};

const icons = { Speech: AudioLines, Vision: Camera, 'Text & safety': FileText };

export default function Home() {
  const [experience, audio] = TRACK_RECORD;
  usePageMeta({
    title: 'Managed Contributor Teams for AI Data | Peskaya',
    description:
      'Peskaya Limited recruits, contracts and manages contributor teams for AI training data: speech, translation, annotation and model evaluation, in the locales each project needs.',
    path: '/',
  });

  return (
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'SiteNavigationElement',
        name: ['What we do', 'Company', 'For contributors', 'Contact'],
        url: ['https://www.peskaya.com/capabilities', 'https://www.peskaya.com/company', 'https://www.peskaya.com/jobs', 'https://www.peskaya.com/contact'],
      }) }} />
      <Navbar />

      <main>
        <section className="ai-hero">
          <Container width="wide" className="ai-hero__inner">
            <div className="ai-hero__copy">
              <div className="ai-eyebrow"><span /> AI TRAINING DATA <i /></div>
              <h1>Managed contributor teams for AI data.</h1>
              <p>
                Peskaya recruits, contracts, trains and pays the people who produce speech,
                language, image and model-evaluation data, in the locales each project needs.
                You work with one registered supplier; we run the workforce and review every
                batch before it reaches you.
              </p>
              <div className="ai-hero__actions">
                <ButtonLink to="/contact" size="lg">Discuss a project <ArrowRight size={17} /></ButtonLink>
                <ButtonLink to="/company" variant="secondary" size="lg">Company and compliance</ButtonLink>
              </div>
            </div>
            <div className="ai-hero__visual"><HeroSignal /></div>
          </Container>
        </section>

        <section className="story-facts" aria-label="Company facts">
          <Container width="wide">
            <dl className="story-facts__grid">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>

        <section className="story-services" id="services">
          <Container width="wide">
            <div className="story-section-title">
              <div className="story-heading__main">
                <div className="ai-kicker">WHAT WE DO</div>
                <h2>Data collection,<br />annotation and<br />evaluation.</h2>
              </div>
              <p>Delivered to your specification and schema, by contributors we recruit for the project.</p>
            </div>
            <div className="story-service-list">
              {services.map(({ icon: Icon, ...service }, index) => (
                <article className="story-service" key={service.title}>
                  <span className="story-service__number">0{index + 1}</span>
                  <Icon className="story-service__icon" size={22} strokeWidth={1.6} />
                  <h3>{service.title}</h3>
                  <p>{service.tasks}</p>
                  <ArrowRight className="story-service__arrow" size={19} />
                </article>
              ))}
            </div>
            <ButtonLink to="/capabilities" variant="secondary">Services in detail <ArrowRight size={16} /></ButtonLink>
          </Container>
        </section>

        <section className="story-process" id="delivery">
          <Container width="wide">
            <div className="story-process__intro">
              <div className="story-heading__main">
                <div className="ai-kicker">HOW AN ENGAGEMENT RUNS</div>
                <h2>From brief<br />to reviewed batch.</h2>
              </div>
              <p>The same four steps for every project, whatever its size.</p>
            </div>
            <div className="story-process__steps">
              {engagement.map(([title, detail], index) => (
                <div className="story-process__step" key={title}>
                  <span>0{index + 1}</span>
                  <strong>{title}</strong>
                  <p>{detail}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        <section className="story-languages" id="languages">
          <Container width="wide">
            <div className="story-languages__head">
              <div className="story-heading__main">
                <div className="ai-kicker">LANGUAGES</div>
                <h2>Recruited by locale,<br />not just by language.</h2>
              </div>
            </div>
            <div className="story-languages__content story-languages__content--text">
              <p className="story-languages__lead">
                Speech and language work is staffed with native speakers of the exact variety
                the project needs (Spanish from Spain, not just Spanish) who live in that
                country. We confirm availability and volume for each locale at scoping,
                before you commit.
              </p>
              <div className="story-languages__detail">
                <span>PREVIOUSLY DELIVERED IN</span>
                <p>{LOCALES_DELIVERED.join('  ·  ')}</p>
                <small>From the founder’s delivery record. Other locales are confirmed project by project.</small>
              </div>
            </div>
          </Container>
        </section>

        <section className="story-proof" id="track-record">
          <Container width="wide">
            <div className="story-proof__label">THE RECORD BEHIND IT</div>
            <div className="story-proof__main">
              <div className="story-proof__lead"><strong>{audio.value.replace(' hours', '')}</strong><span>audio hours delivered</span></div>
              <div className="story-proof__side story-proof__side--single">
                <div><strong>{experience.value}</strong><span>year the founder began AI data work</span></div>
              </div>
            </div>
            <p>{PROVENANCE}</p>
          </Container>
        </section>

        <section className="story-work" id="work">
          <Container width="wide">
            <div className="story-work__heading">
              <div className="story-heading__main">
                <div className="ai-kicker">SELECTED EXPERIENCE</div>
                <h2>Past programmes.</h2>
              </div>
              <p>Client names are withheld under NDA. Scope, volume and duration can be discussed under NDA on request.</p>
            </div>
            <div className="story-work__list">
              {CASE_STUDIES.map((study, index) => {
                const Icon = icons[study.discipline] || FileText;
                return <article className="story-work__item" key={study.title}>
                  <span className="story-work__index">0{index + 1}</span>
                  <Icon size={20} strokeWidth={1.6} />
                  <h3>{study.title}</h3>
                  <p>{summaries[study.discipline] || study.summary}</p>
                </article>;
              })}
            </div>
          </Container>
        </section>

        <section className="story-contact" id="contact">
          <Container width="wide">
            <div className="story-contact__main">
              <div className="ai-kicker">WORKING WITH US</div>
              <h2>Send a brief, or your<br />supplier questionnaire.</h2>
              <ButtonLink to="/contact" size="lg">Discuss a project <ArrowRight size={17} /></ButtonLink>
            </div>
            <div className="story-contact__aside">
              <Check size={18} />
              <div>
                <strong>Looking for project work?</strong>
                <p>Create a contributor profile with your languages and skills, and we’ll contact you when a project matches.</p>
                <ButtonLink to="/jobs" variant="ghostOnDark">Work with Peskaya <ArrowRight size={15} /></ButtonLink>
              </div>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </div>
  );
}
