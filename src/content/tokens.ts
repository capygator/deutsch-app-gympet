/**
 * Umgang mit den Tokens eines Aufgabensatzes.
 *
 * Satzzeichen stehen in der Aufgabenbank als eigenes Token. Der Validator darf
 * sie nicht als Lösung zulassen, und die Oberfläche darf sie nicht anklickbar
 * machen - beide benutzen deshalb dasselbe Prädikat.
 */

const PUNCTUATION_ONLY = /^[.,!?;:„“”"'»«…–-]+$/;

export function isPunctuationToken(token: string): boolean {
  return PUNCTUATION_ONLY.test(token);
}

/** Tokens, die der Spieler zuordnen darf. */
export function clickableTokenIndices(tokens: readonly string[]): number[] {
  return tokens.flatMap((token, index) => (isPunctuationToken(token) ? [] : [index]));
}
