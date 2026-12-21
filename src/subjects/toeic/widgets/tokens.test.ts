import { describe, expect, it } from 'vitest'
import { afterBlank, tokenize } from './tokens'

describe('tokenize', () => {
  it('splits words, finds the blank and marks [clues]', () => {
    const t = tokenize('The store ___ its branch [last week].')
    expect(t.map((x) => x.text)).toEqual(['The', 'store', '___', 'its', 'branch', 'last', 'week.'])
    expect(t.filter((x) => x.marked).map((x) => x.text)).toEqual(['last', 'week.'])
    expect(t.find((x) => x.blank)?.i).toBe(2)
  })

  it('keeps punctuation after a blank and after a marked word', () => {
    const t = tokenize('Sales [rose]. ___, sales fell.')
    expect(t[1]).toMatchObject({ text: 'rose.', marked: true })
    expect(afterBlank(t[2])).toBe(',')
  })

  it('indexes tokens in order', () => {
    expect(tokenize('[If] it ___ , we [will] go').map((x) => x.i)).toEqual([0, 1, 2, 3, 4, 5, 6])
  })
})
