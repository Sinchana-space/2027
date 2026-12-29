export const safeUrl = (raw: string | undefined | null): string => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '#';
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('mailto:') || lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed;
  }
  // Block unsafe schemes like javascript:, data:, vbscript:
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return '#';
  }
  return `https://${trimmed}`;
};
