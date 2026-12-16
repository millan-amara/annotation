const messages = {
  invalid_credentials: "That email and password don’t match. Try again or reset your password.",
  email_not_confirmed: "Confirm your email before signing in. Look for the confirmation link in your inbox or spam folder.",
  email_address_invalid: "Check your email address and try again.",
  weak_password: "Choose a stronger password. Try a longer phrase with letters, numbers and symbols.",
  same_password: "Choose a password you haven’t just used.",
  user_already_exists: "Try signing in with this email or reset your password.",
  otp_expired: "This link has expired. Request a new email and use the latest link.",
};

export function authMessage(error) {
  if (error.status === 429 || error.code?.startsWith("over_")) {
    return "Too many attempts. Wait a few minutes before trying again.";
  }
  if (error.name === "AuthRetryableFetchError" || !navigator.onLine) {
    return "We couldn’t connect. Check your connection and try again.";
  }
  return messages[error.code] || "We couldn’t complete your request. Try again shortly or contact support.";
}
