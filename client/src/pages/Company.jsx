import React from 'react';
import { ShieldCheck, FileSignature, Users, Wallet, Lock, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import { BreadcrumbJsonLd } from '../components/StructuredData';
import Footer from '../components/Footer';
import usePageMeta from '../lib/usePageMeta';
import {
  COMPANY,
  COMPLIANCE,
  PROVENANCE,
  TRACK_RECORD,
  DOCUMENTS_AVAILABLE,
  INFORMATION_SECURITY,
  CASE_STUDIES,
  LOCALES_DELIVERED,
} from '../data/company';
import { Container, Section, SectionHeading, Eyebrow } from '../components/ui/Layout';
import { SpecTable } from '../components/ui/SpecTable';
import { ButtonLink } from '../components/ui/Button';

/**
 * Supplier-qualification page. The audience is a procurement or vendor
 * management team checking whether we can be onboarded as a supplier, so
 * everything here is stated plainly and should be evidenceable on request.
 */
const CompanyPage = () => {
  usePageMeta({
    title: 'Company & Compliance | Peskaya',
    description:
      'Peskaya company registration, workforce contracts, data protection practices and commercial terms for supplier review.',
    path: '/company',
  });

  const entityRows = [
    { label: 'Registered name', value: COMPANY.legalName },
    { label: 'Company registration number', value: COMPANY.registrationNumber },
    { label: 'Tax identification (KRA PIN)', value: COMPANY.taxId },
    { label: 'Entity type', value: 'Private limited company' },
    { label: 'Country of registration', value: COMPANY.country },
    { label: 'Incorporated', value: COMPANY.incorporated },
    { label: 'Registered office', value: COMPANY.registeredOffice },
    { label: 'Data protection registration', value: COMPANY.dataProtectionRegistration },
    { label: 'Contact for procurement', value: COMPANY.email },
    { label: 'Telephone', value: COMPANY.phone },
  ];

  const sections = [
    {
      icon: Users,
      title: 'Workforce',
      points: [
        'Every contributor is contracted directly with Peskaya Limited under our contributor agreement: independent-contractor terms, confidentiality, assignment of rights in work product, and data-handling rules.',
        "Contributors are recruited for each project by locale and skill, and trained on the client's guidelines before they start.",
        'We pay contributors ourselves, on our own schedule, and carry that cost between your invoice cycles.',
      ],
    },
    {
      icon: FileSignature,
      title: 'Contracts',
      points: [
        COMPLIANCE.contracts,
        'We can execute under your master service agreement and your data processing agreement.',
        'Work product and IP transfer to the client on payment, unless your contract specifies otherwise.',
        'We will sign a mutual NDA before receiving project specifications or sample data.',
      ],
    },
    {
      icon: ShieldCheck,
      title: 'Data protection',
      points: [COMPLIANCE.gdpr, COMPLIANCE.kenya, COMPLIANCE.notCertified],
    },
    {
      icon: Lock,
      title: 'Information security',
      points: INFORMATION_SECURITY,
    },
    {
      icon: Wallet,
      title: 'Commercial',
      points: [
        'We invoice as a registered company and can receive international bank transfer in USD or EUR.',
        'Pricing is quoted per unit, per hour or per project, depending on what suits your procurement process.',
        'We prefer to start with a paid pilot batch so quality is proven before volume is committed.',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <BreadcrumbJsonLd trail={[{ name: 'Company & compliance', path: '/company' }]} />
      <Navbar />

      {/* Hero */}
      <Section size="hero" tone="dark">
        <Container>
          <div className="max-w-3xl">
            <Eyebrow tone="dark">Company information</Eyebrow>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold leading-[1.05] text-white">
              Company &amp; compliance
            </h1>
            <p className="mt-8 text-xl text-ink-300 leading-relaxed">
              Company registration, workforce contracts, data protection practices and
              commercial terms. For supporting documents, contact {COMPANY.email}.
            </p>
          </div>
        </Container>
      </Section>

      {/* Legal entity */}
      <Section id="entity">
        <Container>
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4">
              <SectionHeading
                eyebrow="Entity"
                title="Legal entity"
                lede="A private limited company registered in Kenya. Anything not shown here is available on request."
              />
            </div>
            <div className="lg:col-span-8">
              <div className="border-t border-ink-200">
                <SpecTable rows={entityRows} />
              </div>
              <div className="mt-12">
                <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500 mb-4">
                  Documents available on request
                </h3>
                <ul className="divide-y divide-ink-200 border-y border-ink-200">
                  {DOCUMENTS_AVAILABLE.map((doc) => (
                    <li key={doc.name} className="py-3 grid sm:grid-cols-3 gap-1 sm:gap-6">
                      <span className="text-ink-900 font-medium">{doc.name}</span>
                      <span className="sm:col-span-2 text-sm text-ink-600">{doc.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Terms of engagement */}
      <Section id="terms-of-engagement" tone="muted">
        <Container>
          <SectionHeading
            eyebrow="Terms of engagement"
            title="How we contract and operate"
          />
          <div className="mt-12 grid md:grid-cols-2 gap-x-12 gap-y-12">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <div key={section.title} className="border-t border-ink-300 pt-6">
                  <div className="flex items-center gap-3 mb-4">
                    <Icon className="text-accent-600 shrink-0" size={18} />
                    <h3 className="text-lg font-semibold text-ink-950">{section.title}</h3>
                  </div>
                  <ul className="space-y-3">
                    {section.points.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-accent-600 mt-2 h-1 w-1 rounded-full bg-accent-600 shrink-0" />
                        <span className="text-ink-600 text-sm leading-relaxed">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Delivery history */}
      <Section id="track-record">
        <Container>
          <SectionHeading
            eyebrow="Track record"
            title="Delivery history"
            lede={PROVENANCE + ' The clients were subcontracting intermediaries covered by NDA, so they are not named here. We can describe scope, volume and duration under NDA on request.'}
          />

          <div className="mt-12 border-t border-ink-200">
            <SpecTable
              rows={TRACK_RECORD.map((item) => ({
                label: item.label,
                value: item.value,
                detail: item.detail,
              }))}
            />
          </div>

          <div className="mt-12 grid md:grid-cols-3 gap-x-10 gap-y-10">
            {CASE_STUDIES.map((study) => (
              <div key={study.title} className="border-t border-ink-300 pt-6">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-600 mb-3">
                  {study.discipline}
                </div>
                <h3 className="text-lg font-semibold text-ink-950 mb-3 leading-snug">
                  {study.title}
                </h3>
                <ul className="space-y-2">
                  {study.facts.map((fact) => (
                    <li key={fact.label} className="text-sm text-ink-600 leading-relaxed">
                      <span className="text-ink-500">{fact.label}:</span> {fact.value}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-ink-200 flex flex-col md:flex-row md:items-baseline gap-3 md:gap-10">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500 shrink-0">
              Locales delivered in
            </div>
            <p className="text-ink-700">{LOCALES_DELIVERED.join(' · ')}</p>
          </div>
        </Container>
      </Section>

      {/* CTA */}
      <Section tone="dark" size="compact">
        <Container>
          <div className="grid md:grid-cols-12 gap-8 md:items-end">
            <div className="md:col-span-7">
              <h2 className="text-2xl md:text-3xl font-semibold text-white mb-3">
                Need something for your vendor file?
              </h2>
              <p className="text-ink-300 leading-relaxed">
                Send us your supplier questionnaire, NDA or onboarding form. We’ll review
                the requirements and confirm what we can provide.
              </p>
            </div>
            <div className="md:col-span-5 flex flex-wrap gap-3 md:justify-end">
              <ButtonLink href={'mailto:' + COMPANY.email} variant="onDark">
                {COMPANY.email}
              </ButtonLink>
              <ButtonLink to="/contact" variant="ghostOnDark">
                Contact
                <ArrowRight size={16} />
              </ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      <Footer />
    </div>
  );
};

export default CompanyPage;
