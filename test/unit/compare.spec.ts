import { describe, expect, it } from 'vitest'
import {
  buildCompareRows,
  filterCompareRows,
  focusIndexAfterRemoval,
  isSameSelection,
  parseCompareIds,
  toCompareParam,
  toggleCompare,
} from '../../app/utils/compare'
import type { CompareProduct } from '../../app/types/compare'

describe('parseCompareIds', () => {
  it("lit la liste de l'URL dans l'ordre", () => {
    expect(parseCompareIds('3,17,42')).toEqual([3, 17, 42])
  })

  it('ignore les valeurs non numériques', () => {
    expect(parseCompareIds('abc')).toEqual([])
    expect(parseCompareIds('1,abc,2')).toEqual([1, 2])
    expect(parseCompareIds('1.5,-2,0,3')).toEqual([3])
  })

  it('ignore les éléments vides', () => {
    expect(parseCompareIds('1,,2')).toEqual([1, 2])
    expect(parseCompareIds('')).toEqual([])
    expect(parseCompareIds(' 4 , 5 ')).toEqual([4, 5])
  })

  it('supprime les doublons en gardant la première occurrence', () => {
    expect(parseCompareIds('5,5,5')).toEqual([5])
    expect(parseCompareIds('2,1,2')).toEqual([2, 1])
  })

  it('garde au plus `max` identifiants', () => {
    expect(parseCompareIds('1,2,3,4,5')).toEqual([1, 2, 3])
    expect(parseCompareIds('1,2,3', 2)).toEqual([1, 2])
    // Les doublons ne comptent pas dans le maximum
    expect(parseCompareIds('1,1,2,3,4')).toEqual([1, 2, 3])
  })

  it('accepte un tableau (paramètre répété ?ids=1&ids=2 ou cookie)', () => {
    expect(parseCompareIds([])).toEqual([])
    expect(parseCompareIds(['1', '2,3'])).toEqual([1, 2, 3])
    expect(parseCompareIds([7, 8])).toEqual([7, 8])
    expect(parseCompareIds([7, 'x', null, 1.5, { id: 2 }])).toEqual([7])
  })

  it('accepte un nombre seul (cookie "5")', () => {
    expect(parseCompareIds(5)).toEqual([5])
  })

  it('retourne une liste vide pour toute autre entrée', () => {
    expect(parseCompareIds(null)).toEqual([])
    expect(parseCompareIds(undefined)).toEqual([])
    expect(parseCompareIds({ ids: [1] })).toEqual([])
    expect(parseCompareIds(Number.MAX_SAFE_INTEGER + 2)).toEqual([])
  })
})

describe('toggleCompare', () => {
  it('ajoute un produit à la fin', () => {
    expect(toggleCompare([1], 2)).toEqual({ ids: [1, 2], rejected: false })
  })

  it('retire un produit déjà sélectionné', () => {
    expect(toggleCompare([1, 2, 3], 2)).toEqual({ ids: [1, 3], rejected: false })
  })

  it('refuse le 4ᵉ produit sans rien modifier', () => {
    expect(toggleCompare([1, 2, 3], 4)).toEqual({ ids: [1, 2, 3], rejected: true })
  })

  it('permet de retirer un produit quand le comparateur est plein', () => {
    expect(toggleCompare([1, 2, 3], 1)).toEqual({ ids: [2, 3], rejected: false })
  })

  it('respecte un maximum personnalisé', () => {
    expect(toggleCompare([1], 2, 1)).toEqual({ ids: [1], rejected: true })
  })

  it("ne modifie pas le tableau d'origine", () => {
    const ids = [1, 2]
    toggleCompare(ids, 3)
    toggleCompare(ids, 1)
    expect(ids).toEqual([1, 2])
  })
})

describe('isSameSelection / toCompareParam', () => {
  it("compare deux sélections sans tenir compte de l'ordre", () => {
    expect(isSameSelection([1, 2], [2, 1])).toBe(true)
    expect(isSameSelection([1, 2], [1, 3])).toBe(false)
    expect(isSameSelection([1], [1, 2])).toBe(false)
    expect(isSameSelection([], [])).toBe(true)
  })

  it("produit le paramètre d'URL", () => {
    expect(toCompareParam([3, 17, 42])).toBe('3,17,42')
    expect(toCompareParam([])).toBeNull()
  })
})

function product(overrides: Partial<CompareProduct>): CompareProduct {
  return {
    id: 1,
    title: 'Produit',
    price: 10,
    discountPercentage: 0,
    rating: 4,
    availabilityStatus: 'In Stock',
    stock: 10,
    brand: 'Marque',
    category: 'beauty',
    weight: 2,
    dimensions: { width: 10, height: 20.5, depth: 3 },
    warrantyInformation: '1 year warranty',
    shippingInformation: 'Ships in 1 week',
    thumbnail: 'https://cdn.dummyjson.com/x.png',
    ...overrides,
  }
}

function row(products: CompareProduct[], key: string): ReturnType<typeof buildCompareRows>[number] {
  const found = buildCompareRows(products).find((item) => item.key === key)
  if (!found) throw new Error(`Ligne ${key} absente`)
  return found
}

describe('buildCompareRows', () => {
  const a = product({ id: 1, price: 20, rating: 4.5, stock: 3 })
  const b = product({ id: 2, price: 9.99, rating: 3, stock: 50, discountPercentage: 12.4 })
  const c = product({ id: 3, price: 9.99, rating: 2, stock: 0, availabilityStatus: 'Out of Stock' })

  it('contient toutes les caractéristiques demandées, dans l’ordre', () => {
    expect(buildCompareRows([a, b]).map((item) => item.label)).toEqual([
      'Prix',
      'Remise',
      'Note',
      'Disponibilité',
      'Marque',
      'Catégorie',
      'Poids',
      'Dimensions (l × h × p)',
      'Garantie',
      'Livraison',
    ])
  })

  it('met en évidence le prix le plus bas (ex aequo compris) avec un libellé', () => {
    const price = row([a, b, c], 'price')
    expect(price.bestLabel).toBe('Meilleur prix')
    expect(price.cells.map((cell) => cell.best)).toEqual([false, true, true])
  })

  it('met en évidence la note et le stock les plus élevés', () => {
    expect(row([a, b, c], 'rating').cells.map((cell) => cell.best)).toEqual([true, false, false])
    expect(row([a, b, c], 'availability').cells.map((cell) => cell.best)).toEqual([
      false,
      true,
      false,
    ])
  })

  it("ne met rien en évidence si toutes les valeurs sont égales ou s'il n'y a qu'un produit", () => {
    expect(row([a, a], 'price').cells.some((cell) => cell.best)).toBe(false)
    expect(row([a], 'price').cells.some((cell) => cell.best)).toBe(false)
  })

  it('formate les valeurs pour l’affichage', () => {
    expect(row([b], 'price').cells[0]?.text).toMatch(/^9,99\s€$/)
    expect(row([b], 'discount').cells[0]?.text).toBe('-12 %')
    expect(row([a], 'discount').cells[0]?.text).toBe('Aucune')
    expect(row([a], 'rating').cells[0]?.text).toBe('4,5 / 5')
    expect(row([product({ rating: 4.36 })], 'rating').cells[0]?.text).toBe('4,4 / 5')
    expect(row([product({ rating: 4 })], 'rating').cells[0]?.text).toBe('4,0 / 5')
    expect(row([c], 'availability').cells[0]?.text).toBe('Rupture de stock (0 en stock)')
    expect(row([product({ availabilityStatus: 'Low Stock' })], 'availability').cells[0]?.text).toBe(
      'Stock faible (10 en stock)',
    )
    expect(row([product({ availabilityStatus: 'Bientôt' })], 'availability').cells[0]?.text).toBe(
      'Bientôt (10 en stock)',
    )
    expect(row([a], 'dimensions').cells[0]?.text).toBe('10 × 20,5 × 3')
    expect(row([product({ brand: undefined })], 'brand').cells[0]?.text).toBe('—')
  })

  it('repère les lignes identiques pour tous les produits', () => {
    expect(row([a, b], 'category').identical).toBe(true)
    expect(row([a, b], 'price').identical).toBe(false)
    // Un seul produit : rien à masquer
    expect(row([a], 'category').identical).toBe(false)
  })
})

describe('filterCompareRows', () => {
  const rows = buildCompareRows([product({ id: 1, price: 5 }), product({ id: 2, price: 6 })])

  it('garde toutes les lignes par défaut', () => {
    expect(filterCompareRows(rows, false)).toHaveLength(rows.length)
  })

  it('ne garde que les lignes qui diffèrent', () => {
    expect(filterCompareRows(rows, true).map((item) => item.key)).toEqual(['price'])
  })
})

describe('focusIndexAfterRemoval', () => {
  it('donne le focus au bouton suivant, qui prend la place du bouton retiré', () => {
    expect(focusIndexAfterRemoval(3, 0)).toBe(0)
    expect(focusIndexAfterRemoval(3, 1)).toBe(1)
  })

  it('donne le focus au précédent si on a retiré le dernier', () => {
    expect(focusIndexAfterRemoval(3, 2)).toBe(1)
    expect(focusIndexAfterRemoval(2, 1)).toBe(0)
  })

  it('retourne null quand il ne reste plus de bouton', () => {
    expect(focusIndexAfterRemoval(1, 0)).toBeNull()
    expect(focusIndexAfterRemoval(0, 0)).toBeNull()
  })

  it('reste dans les bornes pour un index inattendu', () => {
    expect(focusIndexAfterRemoval(3, -1)).toBe(0)
    expect(focusIndexAfterRemoval(3, 9)).toBe(1)
  })
})
