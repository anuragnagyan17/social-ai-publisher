export interface ClaimCheckResult {
  flagged: boolean;
  flaggedReasons: string[];
}

interface BannedPattern {
  pattern: RegExp;
  reason: string;
}

const BANNED_PATTERNS: BannedPattern[] = [
  { pattern: /\B#1\b|\bnumber\s*(?:one|1)\b/i, reason: 'Unverifiable ranking claim ("#1" / "number one")' },
  { pattern: /\bguaranteed?\b|\b100%\s*(?:effective|success|results?)\b/i, reason: 'Absolute guarantee claim' },
  { pattern: /\bbest\s+in\s+the\s+world\b|\bworld'?s\s+best\b/i, reason: 'Unverifiable superlative ("best in the world")' },
  { pattern: /\bmiracle\b|\bmagic\s+cure\b|\bcures?\b|\bheals?\b/i, reason: 'Unverified medical/health claim' },
  { pattern: /\bclinically\s+proven\b|\bfda\s+approved\b/i, reason: 'Unverified regulatory or clinical claim' },
  { pattern: /\bget\s+rich\b|\bguaranteed\s+(?:income|returns?|profit)\b|\brisk[-\s]?free\b/i, reason: 'Unverified financial claim' },
];

export const checkBannedClaims = (text: string): ClaimCheckResult => {
  const flaggedReasons: string[] = [];

  for (const { pattern, reason } of BANNED_PATTERNS) {
    if (pattern.test(text)) {
      flaggedReasons.push(reason);
    }
  }

  return {
    flagged: flaggedReasons.length > 0,
    flaggedReasons,
  };
};
