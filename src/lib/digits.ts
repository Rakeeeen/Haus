/**
 * Arabic-Indic (٠–٩), Persian (۰–۹) and full-width (０–９) digits as the plain 0–9, whatever keyboard they were typed on;
 * everything else stays.
 */
export const toLatinDigits = (input: string): string =>
  input.replace(/[٠-٩۰-۹０-９]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0xff10 ? code - 0xff10 : code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });

/** What was typed in a number field, as a number can be made of: plain digits and one kind of decimal point. */
export const toNumberText = (input: string): string => toLatinDigits(input).replace(/[\u066b,\u060c]/g, '.').replace(/[^0-9.]/g, '');
