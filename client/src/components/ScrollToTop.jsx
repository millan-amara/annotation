import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/** A hash that names an element on the page, e.g. "#workflow". */
const ANCHOR = /^#[A-Za-z][\w-]*$/;

/**
 * Supabase returns from its emails (sign-up confirmation, password reset)
 * with the session in the URL hash: "#access_token=...&type=signup", or
 * "#error=...&error_code=otp_expired" when the link has expired. If the
 * project's redirect settings send that to a public page instead of the
 * portal, pass it on to the portal page that handles it, hash intact.
 */
function authLanding(pathname, hash) {
  if (pathname.startsWith("/user")) return null;
  if (!/(^#|&)(access_token|error_code)=/.test(hash)) return null;
  if (hash.includes("error_code=")) return "/user/login";
  return hash.includes("type=recovery") ? "/user/reset-password" : "/user/onboarding";
}

/**
 * Restores scroll position on navigation.
 *
 * Previously this watched `pathname` alone and always jumped to the top, which
 * broke the two cases the navbar dropdowns depend on: landing on a URL with a
 * hash, and changing only the hash while already on the page.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const target = authLanding(pathname, hash);
    if (target) {
      navigate(`${target}${hash}`, { replace: true });
      return undefined;
    }

    // Only a plain anchor can be looked up; anything else (such as auth
    // tokens) would make querySelector throw and blank the page.
    if (!ANCHOR.test(hash)) {
      window.scrollTo(0, 0);
      return undefined;
    }

    // The target may not be mounted yet on a cross-page jump, so try on the
    // next frame as well before giving up and going to the top.
    const scrollToTarget = () => {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return true;
      }
      return false;
    };

    if (scrollToTarget()) return undefined;

    const frame = requestAnimationFrame(() => {
      if (!scrollToTarget()) window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, navigate]);

  return null;
}

export default ScrollToTop;
