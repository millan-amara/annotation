import React from 'react';
import { ArrowRight, AudioLines, Camera, Check, FileText } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import HeroSignal from '../components/HeroSignal';
import usePageMeta from '../lib/usePageMeta';
import { CASE_STUDIES, LOCALES_DELIVERED, TRACK_RECORD } from '../data/company';
import { Container } from '../components/ui/Layout';
import { ButtonLink } from '../components/ui/Button';

const services = [
  { icon: AudioLines, title: 'Speech', tasks: 'Transcription · segmentation · time alignment · phonetics' },
  { icon: Camera, title: 'Image & video', tasks: 'Object collection · image annotation · video segmentation' },
  { icon: FileText, title: 'Text & model review', tasks: 'Preference ranking · response authoring · content review' },
];

const workflow = [
  ['01', 'Scope'], ['02', 'Recruit'], ['03', 'Manage'], ['04', 'Review'],
];

const summaries = {
  Speech: 'Transcription, segmentation and phonetic work across multiple locales.',
  Vision: 'Object and product imagery collected to a defined framing and metadata brief.',
  'Text & safety': 'Preference ranking, response authoring and content review.',
};

const icons = { Speech: AudioLines, Vision: Camera, 'Text & safety': FileText };

export default function Home() {
  const [experience, audio, team] = TRACK_RECORD;
  usePageMeta({
    title: 'AI Data Collection & Annotation Teams | Peskaya',
    description: 'Peskaya recruits and manages contributor teams for AI data collection and annotation projects from Nairobi, Kenya.',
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
              <div className="ai-eyebrow"><span /> AI DATA OPERATIONS <i /></div>
              <h1>People-powered data for AI.</h1>
              <p>Peskaya builds and manages contributor teams for data collection, annotation and model review. Based in Nairobi, we handle contributor contracts and payments for each project.</p>
              <div className="ai-hero__actions">
                <ButtonLink to="/contact" size="lg">Discuss a project <ArrowRight size={17} /></ButtonLink>
                <ButtonLink to="/capabilities" variant="secondary" size="lg">Explore services</ButtonLink>
              </div>
            </div>
            <div className="ai-hero__visual"><HeroSignal /></div>
          </Container>
        </section>

        <section className="story-proof" id="track-record">
          <Container width="wide">
            <div className="story-proof__label">FOUNDER EXPERIENCE</div>
            <div className="story-proof__main">
              <div className="story-proof__lead"><strong>{audio.value.replace(' hours', '')}</strong><span>audio hours delivered</span></div>
              <div className="story-proof__side">
                <div><strong>{experience.value}</strong><span>work began</span></div>
                <div><strong>{team.value.split(' ')[0]}</strong><span>contributors at peak</span></div>
              </div>
            </div>
            <p>These figures reflect the founder's independent-contractor work before Peskaya Limited was incorporated in 2025.</p>
          </Container>
        </section>

        <section className="story-services" id="services">
          <Container width="wide">
            <div className="story-section-title">
              <div className="story-heading__main">
                <div className="ai-kicker">WHAT WE DO</div>
                <h2>Data collection<br />&amp; annotation.</h2>
              </div>
              <p>From contributor recruitment to reviewed delivery.</p>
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
            <ButtonLink to="/capabilities" variant="secondary">Explore capabilities <ArrowRight size={16} /></ButtonLink>
          </Container>
        </section>

        <section className="story-process" id="delivery">
          <Container width="wide">
            <div className="story-process__intro">
              <div className="story-heading__main">
                <div className="ai-kicker">HOW THE WORK MOVES</div>
                <h2>From brief<br />to reviewed batch.</h2>
              </div>
              <p>Scope the task. Confirm the team. Review against the brief before handoff.</p>
            </div>
            <div className="story-process__steps">
              {workflow.map(([number, title]) => <div className="story-process__step" key={number}>
                <span>{number}</span><strong>{title}</strong>
              </div>)}
            </div>
          </Container>
        </section>

        <section className="story-languages" id="languages">
          <Container width="wide">
            <div className="story-languages__head">
              <div className="story-heading__main">
                <div className="ai-kicker">LANGUAGE EXPERIENCE</div>
                <h2>Local knowledge.<br />Global delivery.</h2>
              </div>
            </div>
            <div className="story-languages__content">
              <div className="story-languages__count">10<span>+</span></div>
              <div className="story-languages__detail">
                <span>LOCALES IN THE FOUNDER’S DELIVERY RECORD</span>
                <p>{LOCALES_DELIVERED.join('  ·  ')}</p>
                <small>Including Swahili and Hausa. New locale coverage is confirmed during scoping.</small>
              </div>
            </div>
          </Container>
        </section>

        <section className="story-work" id="work">
          <Container width="wide">
            <div className="story-work__heading">
              <div className="story-heading__main">
                <div className="ai-kicker">SELECTED EXPERIENCE</div>
                <h2>Work shaped by<br />real projects.</h2>
              </div>
              <p>Client names are withheld under NDA. Examples from the founder's prior work.</p>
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

        <section className="story-contact" id="jobs">
          <Container width="wide">
            <div className="story-contact__main">
              <div className="ai-kicker">HAVE A PROJECT IN MIND?</div>
              <h2>Let’s start with<br />the brief.</h2>
              <ButtonLink to="/contact" size="lg">Discuss a project <ArrowRight size={17} /></ButtonLink>
            </div>
            <div className="story-contact__aside">
              <Check size={18} />
              <div><strong>Looking for contributor work?</strong><p>Register your languages and country for future opportunities.</p><ButtonLink to="/jobs" variant="ghostOnDark">Contributor opportunities <ArrowRight size={15} /></ButtonLink></div>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </div>
  );
}
