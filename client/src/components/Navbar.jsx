import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { COMPANY } from '../data/company';
import { useT, useLocalePath } from '../i18n/LocaleContext';
import LanguageSwitcher from './LanguageSwitcher';
import { ButtonLink } from './ui/Button';
import { ENABLED_LOCALES } from '../i18n/translations';

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMenu = () => setMobileMenuOpen(false);
  const t = useT();
  const lp = useLocalePath();

  const primaryLinks = [
    { label: t('nav.capabilities'), to: lp('/capabilities'), route: true },
    { label: t('nav.howWeWork'), to: `${lp('/capabilities')}#workflow` },
    { label: t('nav.company'), to: lp('/company'), route: true },
    { label: t('nav.jobs'), to: lp('/jobs'), route: true },
  ];

  const linkClass = ({ isActive } = {}) =>
    `text-[14px] transition-colors ${isActive ? 'text-ink-950 font-semibold' : 'text-ink-600 hover:text-ink-950'}`;

  return (
    <nav className="fixed top-0 z-50 w-full border-b border-[#e9e6ec] bg-white/95 backdrop-blur-md" aria-label="Main navigation">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6">
        <Link to={lp('/')} className="flex shrink-0 items-center gap-2.5" onClick={closeMenu} aria-label={`${COMPANY.name} home`}>
          <img src="/logo.svg" alt="" className="h-8 w-8" />
          <span className="font-display text-[19px] font-semibold tracking-tight text-ink-950">{COMPANY.name}</span>
        </Link>

        <div className="hidden items-center gap-7 min-[900px]:flex lg:gap-8">
          {primaryLinks.map((item) => item.route ? (
            <NavLink key={item.label} to={item.to} end className={linkClass}>{item.label}</NavLink>
          ) : (
            <Link key={item.label} to={item.to} className={linkClass()}>{item.label}</Link>
          ))}
          <LanguageSwitcher />
          <ButtonLink to={lp('/contact')} className="rounded-sm px-4 py-2.5" onClick={closeMenu}>{t('nav.cta')}</ButtonLink>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="rounded-sm p-2 text-ink-800 hover:bg-ink-100 min-[900px]:hidden"
          aria-label={mobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-navigation" className="max-h-[80vh] overflow-y-auto border-t border-[#e9e6ec] bg-white min-[900px]:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-6 py-4">
            {primaryLinks.map((item) => item.route ? (
              <NavLink key={item.label} to={item.to} end onClick={closeMenu} className={({ isActive }) => `rounded-sm px-3 py-3 text-[15px] hover:bg-ink-100 ${isActive ? 'font-semibold text-ink-950' : 'text-ink-800'}`}>
                {item.label}
              </NavLink>
            ) : (
              <Link key={item.label} to={item.to} onClick={closeMenu} className="rounded-sm px-3 py-3 text-[15px] text-ink-800 hover:bg-ink-100">
                {item.label}
              </Link>
            ))}
            {ENABLED_LOCALES.length > 1 && <div className="border-t border-ink-200 px-3 py-4"><LanguageSwitcher onNavigate={closeMenu} /></div>}
            <ButtonLink to={lp('/contact')} className="mt-2 w-full rounded-sm" onClick={closeMenu}>{t('nav.cta')}</ButtonLink>
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
