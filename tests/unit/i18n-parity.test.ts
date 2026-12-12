import { describe, expect, it } from 'vitest'
import { translations } from '../../app/utils/i18n'

describe('i18n parity', () => {
  it('fr has every ar key (and vice versa)', () => {
    const ar = Object.keys(translations.ar).sort()
    const fr = Object.keys(translations.fr).sort()
    expect(fr.filter((k) => !ar.includes(k))).toEqual([])
    expect(ar.filter((k) => !fr.includes(k))).toEqual([])
  })
})
