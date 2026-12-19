const LETTERS: Record<string, string> = {
  ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', ə: 'e',
}
const WORDS: Record<string, string> = { st: 'saint', mt: 'mount' }

/** Lowercase words with accents, punctuation and a leading article removed. */
export function normalise(text: string): string {
  const words = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[øæœßłđðþıə]/g, (c) => LETTERS[c]!)
    .replace(/&/g, ' and ')
    // Apostrophes and dots join ("pa'anga", "U.S."), everything else separates.
    .replace(/['’‘ʻʼ`´.]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .map((w) => WORDS[w] ?? w)
  if (words.length > 1 && /^(the|an?)$/.test(words[0]!)) words.shift()
  return words.join(' ')
}

/** Fold simple English plurals. Applied to guesses and answers alike. */
function singular(word: string): string {
  if (word.length < 4) return word
  if (/ies$/.test(word) && word.length > 4) return word.slice(0, -3) + 'y'
  if (/(s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2)
  if (/[^sui]s$/.test(word)) return word.slice(0, -1)
  return word
}

/** Spacing never matters: "hot dog" and "hotdog" share a key. */
export const exactKey = (text: string): string => normalise(text).replaceAll(' ', '')

export const looseKey = (text: string): string =>
  normalise(text).split(' ').map(singular).join('')
