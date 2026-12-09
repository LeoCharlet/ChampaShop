import { describe, expect, it } from 'vitest'
import {
  parseRecentlyViewedCookie,
  pushRecentlyViewed,
  RECENTLY_VIEWED_MAX,
} from '../../app/utils/recently-viewed'

describe('pushRecentlyViewed', () => {
  it('ajoute le produit en tête de liste', () => {
    expect(pushRecentlyViewed([], 5)).toEqual([5])
    expect(pushRecentlyViewed([2, 1], 3)).toEqual([3, 2, 1])
  })

  it('fait remonter en tête un produit déjà présent, sans doublon', () => {
    expect(pushRecentlyViewed([3, 2, 1], 1)).toEqual([1, 3, 2])
    expect(pushRecentlyViewed([3, 2, 1], 3)).toEqual([3, 2, 1])
  })

  it('garde 10 produits au maximum : le plus ancien sort', () => {
    const ten = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
    const result = pushRecentlyViewed(ten, 11)
    expect(result).toHaveLength(RECENTLY_VIEWED_MAX)
    expect(result[0]).toBe(11)
    expect(result).not.toContain(1)
  })

  it('remonter un produit dans une liste pleine ne fait sortir personne', () => {
    const ten = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
    expect(pushRecentlyViewed(ten, 1)).toEqual([1, 10, 9, 8, 7, 6, 5, 4, 3, 2])
  })

  it('respecte un maximum personnalisé', () => {
    expect(pushRecentlyViewed([2, 1], 3, 2)).toEqual([3, 2])
  })

  it('ignore un identifiant invalide', () => {
    expect(pushRecentlyViewed([2, 1], 0)).toEqual([2, 1])
    expect(pushRecentlyViewed([2, 1], -4)).toEqual([2, 1])
    expect(pushRecentlyViewed([2, 1], 1.5)).toEqual([2, 1])
    expect(pushRecentlyViewed([2, 1], Number.NaN)).toEqual([2, 1])
  })

  it("ne modifie pas le tableau d'origine", () => {
    const ids = [2, 1]
    pushRecentlyViewed(ids, 3)
    expect(ids).toEqual([2, 1])
  })
})

describe('parseRecentlyViewedCookie', () => {
  it('lit un tableau déjà décodé par useCookie, dans l’ordre', () => {
    expect(parseRecentlyViewedCookie([3, 17, 42])).toEqual([3, 17, 42])
  })

  it('relit une chaîne JSON valide', () => {
    expect(parseRecentlyViewedCookie('[4,2]')).toEqual([4, 2])
  })

  it('retourne une liste vide pour un JSON invalide ou un format inattendu', () => {
    expect(parseRecentlyViewedCookie('abc')).toEqual([])
    expect(parseRecentlyViewedCookie('1,,2')).toEqual([])
    expect(parseRecentlyViewedCookie('5,5,5')).toEqual([])
    expect(parseRecentlyViewedCookie('[1,2')).toEqual([])
    expect(parseRecentlyViewedCookie('{"ids":[1]}')).toEqual([])
    expect(parseRecentlyViewedCookie({ ids: [1] })).toEqual([])
    expect(parseRecentlyViewedCookie(42)).toEqual([])
  })

  it('retourne une liste vide pour null, undefined ou un tableau vide', () => {
    expect(parseRecentlyViewedCookie(null)).toEqual([])
    expect(parseRecentlyViewedCookie(undefined)).toEqual([])
    expect(parseRecentlyViewedCookie([])).toEqual([])
  })

  it('ignore les valeurs non numériques ou invalides du tableau', () => {
    expect(parseRecentlyViewedCookie([1, 'abc', '2', null, 0, -3, 2.5, 4])).toEqual([1, 4])
  })

  it('supprime les doublons en gardant la première occurrence', () => {
    expect(parseRecentlyViewedCookie([5, 5, 5])).toEqual([5])
    expect(parseRecentlyViewedCookie('[2,1,2]')).toEqual([2, 1])
  })

  it('garde 10 produits au maximum', () => {
    const fifteen = Array.from({ length: 15 }, (_, index) => index + 1)
    expect(parseRecentlyViewedCookie(fifteen)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })
})
