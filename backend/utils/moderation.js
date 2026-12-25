/**
 * Automated content & communication moderation helper.
 * Flags suspicious off-platform payment evasion, phishing, or abusive patterns
 * so admins can review while keeping legitimate collaboration smooth.
 */
const FLAGGED_PATTERNS = [
  { pattern: /\b(pay\s+outside|western\s+union|wire\s+directly|bypass\s+escrow)\b/i, reason: 'Potential off-platform payment evasion' },
  { pattern: /\b(scam|fraud|stolen\s+card|phishing)\b/i, reason: 'Suspicious fraud-related keyword' },
  { pattern: /(bit\.ly|tinyurl\.com|free-crypto)/i, reason: 'Suspicious shortened or spam link' },
];

function checkContentModeration(text = '') {
  if (!text || typeof text !== 'string') {
    return { isFlagged: false, reason: '' };
  }
  for (const rule of FLAGGED_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { isFlagged: true, reason: rule.reason };
    }
  }
  return { isFlagged: false, reason: '' };
}

module.exports = { checkContentModeration };
