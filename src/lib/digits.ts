/**
 * Arabic-Indic (٠–٩), Persian (۰–۹) and full-width (０–９) digits as the plain 0–9, whatever keyboard they were typed on;
 * everything else stays.
 */
export const toLatinDigits = (input: string): string =>
  input.replace(/[٠-٩۰-۹０-９]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0xff10 ? code - 0xff10 : code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
