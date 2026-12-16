import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, AudioLines, Camera, Languages, Scale } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import WorkSample from '../components/WorkSample';
import usePageMeta from '../lib/usePageMeta';
import { COMPANY, PROJECT_LANGUAGES } from '../data/company';
import { Container, Eyebrow, Section, SectionHeading } from '../components/ui/Layout';
import { ButtonLink } from '../components/ui/Button';

const services = [
  ['speech', AudioLines, 'Speech data', 'Turn audio into time-aligned transcripts with speaker labels, segments and phonetic detail.'],
  ['text', Languages, 'Text and translation', 'Translate and review text for a specific audience, classify content or write prompts and responses.'],
  ['evaluation', Scale, 'Model evaluation', 'Compare model responses, grade search results and review content against your rubric.'],
  ['vision', Camera, 'Image and video', 'Collect product images to a brief, label objects and mark the start and end of events in video.'],
];

const stages = [
  ['Define the brief', 'Tell us the task, languages, volume and deadline. We confirm staffing, price and a delivery schedule.'],
  ['Prepare the team', 'We contract contributors directly and train them on your examples and acceptance criteria.'],
  ['Review a paid pilot', 'Check a small batch for accuracy, coverage and file format. Agree on changes before committing to volume.'],
  ['Deliver in batches', 'We review each batch, correct issues and deliver in your agreed format. We handle contributor payments.'],
];

export default function Home() {
  usePageMeta({
    title: 'Managed AI Data Collection and Annotation | Peskaya',
    description: 'Peskaya recruits and manages local teams for multilingual transcription, translation, image annotation and model evaluation. Start with a paid pilot.',
    path: '/',
  });

  return (
    <div className="bg-white text-ink-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'SiteNavigationElement',
        name: ['What we do', 'Company', 'For contributors', 'Contact'],
        url: ['/capabilities', '/company', '/jobs', '/contact'].map(path => COMPANY.siteUrl + path),
      }) }} />
      <Navbar />
      <main>
        <section className="market-hero">
          <Container className="market-split">
            <div>
              <Eyebrow>AI training and evaluation data</Eyebrow>
              <h1>Managed AI data collection and annotation.</h1>
              <p className="market-lede">
                We recruit and train local teams to transcribe speech, translate text, label images and evaluate AI responses.
                Start with a paid pilot to see how the work meets your standards.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink to="/contact" size="lg">Discuss a project <ArrowRight size={18} /></ButtonLink>
                <ButtonLink to="/capabilities" size="lg" variant="secondary">Explore capabilities</ButtonLink>
              </div>
            </div>
            <WorkSample />
          </Container>
        </section>

        <Section id="services" size="compact" className="border-t border-ink-200">
          <Container>
            <Eyebrow>What we do</Eyebrow>
            <h2 className="market-heading mb-9">What your team receives</h2>
            <div className="border-t border-ink-200">
              {services.map(([id, Icon, title, body], i) => (
                <Link key={id} to={'/capabilities#' + id} className="service-row group">
                  <span className="hidden font-mono text-sm text-ink-500 sm:block">0{i + 1}</span>
                  <Icon size={24} className="text-accent-600" aria-hidden="true" />
                  <h3 className="text-xl font-semibold group-hover:text-accent-700 md:text-2xl">{title}</h3>
                  <p className="leading-relaxed text-ink-600">{body}</p>
                  <ArrowUpRight className="text-accent-600 transition-transform group-hover:translate-x-1" size={21} />
                </Link>
              ))}
            </div>
          </Container>
        </Section>

        <Section tone="dark" id="languages">
          <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-24">
            <div>
              <Eyebrow tone="dark">Language and location</Eyebrow>
              <h2 className="market-heading text-white">Which Spanish does your project need?</h2>
              <p className="market-lede text-ink-300">A brief for Madrid may call for different vocabulary and pronunciation than one for Bogotá. We recruit native speakers who live in the country you specify and check the regional variety before work begins.</p>
              <ButtonLink to="/contact" variant="ghostOnDark" className="mt-7">Check availability <ArrowRight size={17}/></ButtonLink>
            </div>
            <div>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-accent-200">Languages</h3>
              <ul className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
                {PROJECT_LANGUAGES.map(language => <li key={language} className="border-t border-white/20 py-4 font-display text-lg text-white">{language}</li>)}
              </ul>
              <p className="mt-4 text-sm leading-relaxed text-ink-300">Need another language? Share the region and volume with us. We confirm availability and timing for each project.</p>
            </div>
          </Container>
        </Section>

        <Section id="delivery">
          <Container>
            <SectionHeading eyebrow="How we work" title="From a paid pilot to regular delivery" />
            <ol className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
              {stages.map(([title, body], i) => <li key={title} className="border-t border-ink-300 pt-5">
                <span className="font-mono text-sm text-accent-700">0{i + 1}</span>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-3 leading-relaxed text-ink-600">{body}</p>
              </li>)}
            </ol>
            <Link className="market-link mt-8" to="/capabilities#quality">See how we review data <ArrowRight size={17}/></Link>
          </Container>
        </Section>

        <Section tone="muted" size="compact">
          <Container className="grid items-start gap-7 md:grid-cols-2 md:gap-20">
            <SectionHeading eyebrow="Supplier information" title="One partner for your project" />
            <div>
              <p className="text-lg leading-relaxed text-ink-700">{COMPANY.legalName} is registered in Kenya. We contract and pay contributors directly, sign confidentiality agreements and invoice in USD or EUR.</p>
              <Link className="market-link mt-5" to="/company#entity">Registration and supplier documents <ArrowRight size={17}/></Link>
            </div>
          </Container>
        </Section>

        <Section tone="dark" size="compact" id="contact">
          <Container className="grid gap-10 md:grid-cols-[3fr_2fr]">
            <div>
              <h2 className="market-heading text-white">What data do you need?</h2>
              <p className="mt-4 text-ink-300">Share the task, languages, volume and target date.</p>
              <ButtonLink className="mt-6" to="/contact" variant="onDark">Discuss a project <ArrowRight size={17}/></ButtonLink>
            </div>
            <div className="border-t border-white/20 pt-7 md:border-t-0 md:border-l md:pt-0 md:pl-12">
              <h3 className="text-xl font-semibold text-white">Looking for paid project work?</h3>
              <p className="mt-3 leading-relaxed text-ink-300">Explore available projects and choose whether to receive invitations that match your skills.</p>
              <ButtonLink className="mt-6" to="/jobs" variant="ghostOnDark">Work with Peskaya <ArrowRight size={17}/></ButtonLink>
            </div>
          </Container>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
