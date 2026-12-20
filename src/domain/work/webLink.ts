/** What a person typed as a link, as an address that can be opened; null when it isn't one (or would run something). */
export function webLink(typed: string): string | null {
  const text = typed.trim();
  if (!text || /\s/.test(text)) return null;
  if (/^(https?:\/\/.|mailto:.|tel:.)/i.test(text)) return text;
  // Any other scheme (javascript:, data:, file:) is not a page to go to.
  if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return null;
  if (/^[^@/]+@[^@/]+\.[^@/]+$/.test(text)) return `mailto:${text}`;
  return /^[^/?#]+\.[^/?#.]{2,}([/?#]|$)/.test(text) ? `https://${text}` : null;
}
