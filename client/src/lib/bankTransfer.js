export const BANK_FIELDS = [
  "bank_country", "bank_name", "bank_branch", "account_name", "account_number",
  "iban", "swift_code", "beneficiary_address", "bank_address", "routing_code",
  "intermediary_details",
];

// Check the international checksum. This does not verify account ownership.
function validIban(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  let remainder = 0;
  for (const character of iban.slice(4) + iban.slice(0, 4)) {
    const n = parseInt(character, 36);
    remainder = (remainder * (n < 10 ? 10 : 100) + n) % 97;
  }
  return remainder === 1;
}

// The form supplies trimmed values, with blank fields converted to null.
export function bankProblem(row) {
  if (!row.bank_country || !row.bank_name || !row.account_name) {
    return "Enter the bank country, bank name and account holder’s name.";
  }
  const domestic = row.bank_country === "Kenya";
  if (!row.account_number && (domestic || !row.iban)) {
    return domestic ? "Enter your account number." : "Enter your IBAN or account number.";
  }
  if (row.iban && !validIban(row.iban)) return "Check the IBAN against your bank statement.";
  if (!domestic && !row.swift_code) return "Enter your bank’s SWIFT / BIC code.";
  if (row.swift_code && !/^[A-Z0-9]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(row.swift_code)) {
    return "Check the SWIFT / BIC code. It should contain 8 or 11 characters.";
  }
  return "";
}

export function transferDetails(row) {
  return [
    ["Account holder", row.account_name],
    ["Account holder address", row.beneficiary_address],
    ["Bank", row.bank_name],
    ["Bank country", row.bank_country],
    ["Branch", row.bank_branch],
    ["Bank address", row.bank_address],
    ["Account number", row.account_number],
    ["IBAN", row.iban],
    ["SWIFT / BIC", row.swift_code],
    ["Routing or clearing code", row.routing_code],
    ["Intermediary bank", row.intermediary_details],
  ].filter(([, value]) => value);
}
