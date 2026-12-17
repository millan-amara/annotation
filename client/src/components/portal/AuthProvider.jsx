import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { AuthContext, hasConsented, isProfileComplete } from "../../lib/portal";
import { CONTRIBUTOR_AGREEMENT, ROSTER_CONSENT } from "../../data/portal";
import { projectFromRow } from "../../lib/projects";

export default function AuthProvider({ children }) {
  // undefined while the stored session is being read, null when signed out.
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [consents, setConsents] = useState([]);
  const [payout, setPayout] = useState(null);
  const [applications, setApplications] = useState([]);
  // Open and closed projects; admins also get drafts (enforced in the database).
  const [projects, setProjects] = useState([]);
  // Slugs of the projects this person manages (see migration 009).
  const [managed, setManaged] = useState([]);
  const [loadedFor, setLoadedFor] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) =>
      setSession(next)
    );
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id ?? null;

  const refresh = useCallback(async () => {
    if (!userId) return;
    const [p, c, pay, apps, proj, pm] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase
        .from("consents")
        .select("*")
        .eq("user_id", userId)
        .order("created_at"),
      supabase.from("payout_details").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("applications").select("*").eq("user_id", userId),
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("project_managers").select("project").eq("user_id", userId),
    ]);
    setError(p.error || c.error || pay.error || apps.error || proj.error || null);
    setProfile(p.data ?? null);
    setConsents(c.data ?? []);
    setPayout(pay.data ?? null);
    setApplications(apps.data ?? []);
    setProjects((proj.data ?? []).map(projectFromRow));
    // Not an error when the table doesn't exist yet: nobody manages anything.
    setManaged((pm.data ?? []).map((row) => row.project));
    setLoadedFor(userId);
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    consents,
    payout,
    applications,
    projects,
    findProject: (slug) => projects.find((x) => x.slug === slug),
    managed,
    isStaff: Boolean(profile?.is_admin) || managed.length > 0,
    onboarded: Boolean(profile) &&
      isProfileComplete(profile) &&
      hasConsented(consents, ROSTER_CONSENT.form, ROSTER_CONSENT) &&
      hasConsented(consents, CONTRIBUTOR_AGREEMENT.form, CONTRIBUTOR_AGREEMENT),
    error,
    refresh,
    loading: session === undefined || (userId !== null && loadedFor !== userId),
    signOut: () => supabase.auth.signOut(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
