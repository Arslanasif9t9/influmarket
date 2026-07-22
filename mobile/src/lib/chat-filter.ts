// Anti-bypass chat filter (see PLANNING.md §3, layer 2).
// Detects and masks contact info so deals can't easily move off-platform.

const MASK = '▓▓▓▓▓';

interface Pattern {
  re: RegExp;
  label: string;
}

const PATTERNS: Pattern[] = [
  // Emails
  { re: /\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b/gi, label: 'email address' },
  // Pakistani mobile numbers (03xx-xxxxxxx and +92 variants)
  { re: /\b(?:\+?92[\s-]?|0)3\d{2}[\s-]?\d{7}\b/g, label: 'phone number' },
  // Generic long digit sequences that look like phone numbers
  { re: /(?:\+?\d[\s().-]?){10,15}\d/g, label: 'phone number' },
  // Links (all links blocked in chat — delivery links go through the order screen)
  { re: /\b(?:https?:\/\/|www\.)\S+/gi, label: 'link' },
  // Off-platform messaging apps
  { re: /\b(whats\s?app|telegram|signal|viber|imo|wechat)\b/gi, label: 'external app' },
];

export interface FilterResult {
  /** Message text with contact info masked. */
  clean: string;
  /** Human-readable labels of what was removed (empty = clean message). */
  violations: string[];
}

export function filterContactInfo(text: string): FilterResult {
  let clean = text;
  const violations = new Set<string>();

  for (const { re, label } of PATTERNS) {
    re.lastIndex = 0;
    if (re.test(clean)) {
      violations.add(label);
      re.lastIndex = 0;
      clean = clean.replace(re, MASK);
    }
  }

  return { clean, violations: [...violations] };
}
