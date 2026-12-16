import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { authMessage } from "../../lib/authMessage";
import { useAuth } from "../../lib/portal";
import { AuthShell } from "../../components/portal/PortalLayout";
import { Field, Input, Notice, PasswordInput, Spinner } from "../../components/portal/Controls";
import { MailCheck } from "lucide-react";
import { Button } from "../../components/ui/Button";

const TITLES = {
  signin: "Welcome back",
  signup: "Create your contributor account",
  forgot: "Reset your password",
};

// Where each kind of email link lands.
const signupRedirect = () => `${window.location.origin}/user/onboarding`;
const resetRedirect = () => `${window.location.origin}/user/reset-password`;

/**
 * Shown in place of the form once an email has gone out, so the form can't be
 * submitted twice and the next step is the only thing on screen.
 */
function EmailSent({ kind, email, onBack }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ tone: "success", text: "" });

  const [remaining, setRemaining] = useState(60);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const resend = async () => {
    if (busy || remaining) return;
    setBusy(true);
    setStatus({ tone: "success", text: "" });
    try {
      const { error } = kind === "signup"
        ? await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: signupRedirect() } })
        : await supabase.auth.resetPasswordForEmail(email, { redirectTo: resetRedirect() });
      if (error) throw error;
      setRemaining(60);
      setStatus({ tone: "success", text: "Email requested. Use the most recent link." });
    } catch (error) {
      setStatus({ tone: "error", text: authMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Check your email">
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-accent-50 p-4">
          <MailCheck size={22} className="shrink-0 text-accent-700" aria-hidden="true" />
          <p role="status" className="min-w-0 text-sm leading-relaxed text-ink-800">
            {kind === "signup" ? (
              <>Open the link we sent to <strong>{email}</strong> to confirm your email and complete your contributor profile.</>
            ) : (
              <>If <strong>{email}</strong> has an account, we’ve sent a link to choose a new password.</>
            )}
          </p>
        </div>
        <p className="text-sm leading-relaxed text-ink-600">
          Allow a few minutes for delivery. If the email hasn’t arrived, check your spam or promotions folder.
        </p>
        <Notice tone={status.tone}>{status.text}</Notice>
        <Button className="w-full" onClick={resend} disabled={remaining > 0} loading={busy}>
          {remaining ? `Resend email in ${remaining}s` : "Resend email"}
        </Button>
        <div className="text-center text-sm">
          <button className="font-semibold text-accent-700 hover:underline" onClick={onBack}>Use a different email</button>
        </div>
      </div>
    </AuthShell>
  );
}

export default function PortalLogin({ mode = "signin" }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(() => /error_code=/.test(location.hash)
    ? "This link has expired or was already used. Sign in or request a new link."
    : "");
  const signup = mode === "signup";
  const forgot = mode === "forgot";
  const signin = mode === "signin";

  if (loading) return <Spinner />;
  if (user) return <Navigate to={location.state?.from || "/user/dashboard"} replace />;
  if (sent) return <EmailSent kind={mode} email={email} onBack={() => setSent(false)} />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      let result;
      if (signin) {
        result = await supabase.auth.signInWithPassword({ email, password });
      } else if (signup) {
        result = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: signupRedirect() } });
      } else {
        result = await supabase.auth.resetPasswordForEmail(email, { redirectTo: resetRedirect() });
      }
      if (result.error) throw result.error;
      if (forgot || (signup && !result.data.session)) setSent(true);
    } catch (error) {
      setError(authMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={TITLES[mode]}>
      <p className="mb-6 text-[15px] leading-relaxed text-ink-600">
        {signin && "Sign in to your contributor account."}
        {signup && "Confirm your email, complete your profile and discover projects that match your skills."}
        {forgot && "Enter your account email and we’ll send you a link to choose a new password."}
      </p>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Email address">
          <Input type="email" name="email" autoComplete="email" required readOnly={busy}
            value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        {!forgot && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <label htmlFor="password" className="text-[15px] font-medium">Password</label>
              {signin && <Link className="text-sm" state={location.state} to="/user/forgot-password">Forgot password?</Link>}
            </div>
            <PasswordInput id="password" name="password" required minLength={signup ? 8 : undefined}
              autoComplete={signup ? "new-password" : "current-password"}
              aria-describedby={signup ? "password-help" : undefined} />
            {signup && <p id="password-help" className="text-[13px] text-ink-500">Use at least 8 characters.</p>}
          </div>
        )}
        <Notice tone="error">{error}</Notice>
        <Button type="submit" loading={busy} className="w-full">
          {signin ? "Sign in" : signup ? "Create account" : "Send reset link"}
        </Button>
      </form>
      <p className="mt-6 border-t border-ink-100 pt-5 text-center text-sm text-ink-600">
        {signin ? "New to Peskaya? " : signup ? "Already have an account? " : ""}
        <Link state={location.state} to={signin ? "/user/signup" : "/user/login"}>
          {signin ? "Create an account" : forgot ? "Back to sign in" : "Sign in"}
        </Link>
      </p>
    </AuthShell>
  );
}
