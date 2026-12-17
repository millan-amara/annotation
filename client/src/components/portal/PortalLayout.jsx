import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, FolderOpen, Files, Wallet, User, Shield, LogOut, CircleHelp, ChevronDown } from "lucide-react";
import { useAuth, usePortalTitle } from "../../lib/portal";
import { COMPANY } from "../../data/company";
import "./portal.css";

const NAV = [
  ["dashboard", "Overview", LayoutDashboard],
  ["projects", "Projects", FolderOpen],
  ["submissions", "Submissions", Files],
  ["payments", "Payments", Wallet],
  ["profile", "Profile", User],
];

function Brand({ to = "/user/dashboard" }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink-950">
      <img src="/logo.svg" alt="" className="size-7" />
      {COMPANY.name}
    </Link>
  );
}

function SupportDetails() {
  return (
    <>
      <p className="mb-1 font-semibold">Contributor support</p>
      <p>Email us at <a className="select-all text-accent-700 underline" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></p>
      <p className="mt-2 text-ink-600">Describe the issue and include your account email. Please leave out passwords and verification codes.</p>
    </>
  );
}

function HeaderDropdown({ children }) {
  const { pathname } = useLocation();
  const menuRef = useRef(null);
  useEffect(() => {
    const menu = menuRef.current;
    menu.open = false;
    const dismiss = event => {
      if (!menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [pathname]);

  return (
    <details ref={menuRef} className="relative" onBlur={e => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
    }} onKeyDown={e => {
      if (e.key === "Escape") {
        e.currentTarget.open = false;
        e.currentTarget.querySelector("summary").focus();
      }
    }}>
      {children}
    </details>
  );
}

export default function PortalLayout({ title, children, wide = false, aside = null, intro, summary }) {
  usePortalTitle(title);
  const { profile, signOut, isStaff, onboarded } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Project managers see "Manage"; only admins have the full admin area.
  const staffLabel = profile.is_admin ? "Admin" : "Manage";
  const section = NAV.find(([path]) => pathname.startsWith("/user/" + path))?.[1] || staffLabel;
  const name = profile.full_name || profile.email;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  const admin = isStaff && (
    <NavLink className="portal-link" to="/user/admin"><Shield size={18} />{staffLabel}</NavLink>
  );
  // Contributor pages need a finished profile; staff can skip onboarding.
  const links = !onboarded ? [] : NAV.map(([path, label, Icon]) => (
    <NavLink key={path} className="portal-link" to={"/user/" + path}>
      <Icon size={19} strokeWidth={1.8} aria-hidden="true" />{label}
    </NavLink>
  ));

  return (
    <div className="portal min-h-screen bg-ink-50 md:pl-56">
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col border-r border-ink-200 bg-white md:flex">
        <div className="flex h-16 items-center px-6"><Brand /></div>
        <p className="px-6 pt-7 pb-3 text-xs font-semibold tracking-wider text-ink-500 uppercase">{onboarded ? "Contributor" : "Staff"}</p>
        <nav className="space-y-1 px-3">{links}{admin}</nav>
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink-200 bg-white px-4 md:px-8">
        <div className="md:hidden"><Brand /></div>
        <span className="hidden text-sm font-medium text-ink-700 md:block">{section}</span>
        <div className="flex items-center gap-4">
          <HeaderDropdown>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-ink-600 hover:text-accent-700">
              <CircleHelp size={17} aria-hidden="true" /> Help
            </summary>
            <div className="fixed inset-x-4 top-16 rounded-xl border border-ink-200 bg-white p-5 text-sm leading-relaxed shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-80">
              <SupportDetails />
            </div>
          </HeaderDropdown>
          <HeaderDropdown>
            <summary aria-label="Account menu" className="flex h-11 cursor-pointer list-none items-center gap-2">
              <span className="grid size-9 place-items-center rounded-full bg-accent-100 text-sm font-semibold text-accent-700">{initials}</span>
              <ChevronDown size={15} />
            </summary>
            <div className="absolute right-0 top-full w-60 rounded-xl border border-ink-200 bg-white p-2 shadow-lg">
              <p className="truncate px-3 py-2 text-sm font-semibold">{name}</p>
              {onboarded && <Link className="portal-link" to="/user/profile"><User size={18}/>Profile</Link>}
              <div className="md:hidden">{admin}</div>
              <button className="portal-link w-full" onClick={async () => {
                await signOut();
                navigate("/user/login", { replace: true });
              }}><LogOut size={18}/>Sign out</button>
            </div>
          </HeaderDropdown>
        </div>
      </header>
      <main className={`mx-auto space-y-6 px-4 pt-6 pb-28 sm:px-6 md:px-8 md:py-9 ${wide || aside ? "max-w-6xl" : "max-w-3xl"}`}>
        <div>
          <h1 className="text-2xl font-semibold text-ink-950 sm:text-[30px]">{title}</h1>
          {intro && <p className="mt-1.5 text-[15px] text-ink-600">{intro}</p>}
        </div>
        {summary}
        <div className={aside ? "grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]" : ""}>
          <div className="min-w-0 space-y-5">{children}</div>
          {aside && <aside className="min-w-0 space-y-5">{aside}</aside>}
        </div>
      </main>
      {onboarded && <nav className="portal-tabs fixed inset-x-0 bottom-0 z-20 flex border-t border-ink-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">{links}</nav>}
    </div>
  );
}

export function OnboardingShell({ step, total, title, intro, footer, onSignOut, children }) {
  usePortalTitle(title);
  return (
    <div className="portal min-h-screen bg-ink-50">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col bg-white shadow-sm px-5 sm:px-6">
        <header className="pt-5">
          <div className="flex h-11 items-center justify-between">
            <Brand />
            <div className="flex items-center gap-4">
              <span className="text-sm text-ink-500">Step {step} of {total}</span>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                className="flex h-11 w-8 items-center justify-center text-ink-400 hover:text-ink-700"
              >
                <LogOut size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`h-1 rounded-full ${i < step ? "bg-accent-600" : "bg-ink-100"}`} />
            ))}
          </div>
        </header>

        <main className="flex-1 pb-8 pt-9 sm:pt-12">
          <h1 className="font-display text-[28px] font-semibold leading-[1.08] text-ink-950">{title}</h1>
          {intro && <p className="mt-2 text-base leading-relaxed text-ink-600">{intro}</p>}
          <div className="mt-7">{children}</div>
        </main>

        <footer className="sticky bottom-0 -mx-5 border-t border-ink-100 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:-mx-6 sm:px-6">
          {footer}
        </footer>
      </div>
    </div>
  );
}

/** Centred card for the signed-out pages: sign in, sign up, password reset. */
export function AuthShell({ title, children }) {
  const [showSupport, setShowSupport] = useState(false);
  usePortalTitle(title);
  return (
    <main className="portal portal-auth flex min-h-dvh flex-col items-center justify-center px-4 py-8 sm:py-12">
      <div className="mb-6 flex items-center gap-3">
        <Brand to="/" />
        <span className="border-l border-ink-300 pl-3 text-sm font-medium text-ink-600">Contributor portal</span>
      </div>
      <section className="auth-card w-full max-w-[436px] rounded-2xl border border-ink-200 bg-white px-5 py-7 sm:p-9">
        <h1 className="mb-3 text-[26px] font-semibold leading-tight text-ink-950 sm:text-[28px]">{title}</h1>
        {children}
      </section>
      <footer className="mt-5 flex flex-wrap justify-center gap-x-5 text-[13px] text-ink-600">
        <Link to="/">Back to {COMPANY.name}</Link>
        <button type="button" className="py-2 hover:text-accent-700 hover:underline"
          aria-expanded={showSupport} aria-controls="auth-support"
          onClick={() => setShowSupport(open => !open)}>
          Support
        </button>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
      </footer>
      <div id="auth-support" hidden={!showSupport} className="mt-2 w-full max-w-[436px] rounded-xl border border-ink-200 bg-white p-4 text-center text-sm">
        <SupportDetails />
      </div>
    </main>
  );
}
