/**
 * Sentences in the TOEIC widgets are written as plain strings:
 *   `___`      the blank
 *   `[word]`   a marked word (a clue, or a word with a role); `[two words]` marks both
 * Punctuation stays attached to the word before it, as in the text.
 */
export interface Token {
  text: string
  /** marked with [ ] */
  marked: boolean
  blank: boolean
  /** index among all tokens */
  i: number
}

export function tokenize(sentence: string): Token[] {
  const out: Token[] = []
  // split into [ … ] groups and plain runs
  for (const part of sentence.match(/\[[^\]]+\][^\s[]*|[^\s[]+/g) ?? []) {
    const m = /^\[([^\]]+)\](.*)$/.exec(part)
    if (m) {
      const words = m[1].split(/\s+/)
      words.forEach((w, k) => out.push({ text: k === words.length - 1 ? w + m[2] : w, marked: true, blank: false, i: out.length }))
    } else {
      out.push({ text: part, marked: false, blank: /^_{3,}/.test(part), i: out.length })
    }
  }
  return out
}

/** The blank token's trailing punctuation, e.g. `___,` → `,`. */
export const afterBlank = (t: Token) => t.text.replace(/^_+/, '')
