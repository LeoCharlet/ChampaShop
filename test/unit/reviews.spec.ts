import { describe, expect, it } from 'vitest'
import type { ApiProduct, Review } from '../../app/types/dummyjson'
import {
  averageRating,
  computeRatingDistribution,
  filterReviews,
  formatReviewDate,
  parseReviewRatings,
  parseReviewSort,
  RATING_VALUES,
  sortReviews,
  toggleRating,
  toReviewQuery,
  withoutReviewerEmails,
} from '../../app/utils/reviews'
import fixture from '../../tests/fixtures/reviews.json'

const reviews: Review[] = fixture

function review(rating: number, date = '2025-01-01T00:00:00.000Z'): Review {
  return { rating, date, comment: 'Test', reviewerName: 'Test' }
}

function percents(list: Review[]): number[] {
  const distribution = computeRatingDistribution(list)
  return RATING_VALUES.map((value) => distribution[value].percent)
}

describe('jeu de données', () => {
  it('contient au moins 50 avis, avec toutes les notes', () => {
    expect(reviews.length).toBeGreaterThanOrEqual(50)
    expect(new Set(reviews.map((item) => item.rating)).size).toBe(5)
  })
})

describe('withoutReviewerEmails', () => {
  it('retire les adresses e-mail et garde le reste', () => {
    const product = {
      id: 1,
      reviews: [{ ...review(4), reviewerEmail: 'test@example.com' }],
    } as ApiProduct
    const result = withoutReviewerEmails(product)
    expect(JSON.stringify(result)).not.toContain('@')
    expect(result).toEqual({ id: 1, reviews: [review(4)] })
  })
})

describe('averageRating', () => {
  it('calcule la moyenne, 0 sans avis', () => {
    expect(averageRating([review(5), review(4), review(3)])).toBe(4)
    expect(averageRating([])).toBe(0)
  })
})

describe('computeRatingDistribution', () => {
  it('compte les avis par note', () => {
    const distribution = computeRatingDistribution([review(5), review(5), review(1), review(3)])
    expect(distribution[5]).toEqual({ count: 2, percent: 50 })
    expect(distribution[3]).toEqual({ count: 1, percent: 25 })
    expect(distribution[2]).toEqual({ count: 0, percent: 0 })
  })

  it('donne le point manquant à la meilleure note en cas d’égalité (3 × 33,33 %)', () => {
    expect(percents([review(5), review(3), review(1)])).toEqual([34, 0, 33, 0, 33])
  })

  it('donne les points manquants aux plus grands restes', () => {
    // 6 avis : 4/6 = 66,67 % ; 1/6 = 16,67 % ; 1/6 = 16,67 %
    expect(percents([1, 1, 1, 1, 2, 3].map((rating) => review(rating)))).toEqual([0, 0, 17, 17, 66])
  })

  it('totalise toujours 100 %', () => {
    for (let size = 1; size <= reviews.length; size++) {
      const total = percents(reviews.slice(0, size)).reduce((sum, percent) => sum + percent, 0)
      expect(total).toBe(100)
    }
  })

  it('reste à 0 % sans avis', () => {
    expect(percents([])).toEqual([0, 0, 0, 0, 0])
  })
})

describe('sortReviews', () => {
  const old4 = review(4, '2024-01-01T00:00:00.000Z')
  const recent4 = review(4, '2025-06-01T00:00:00.000Z')
  const middle5 = review(5, '2025-01-01T00:00:00.000Z')
  const list = [old4, middle5, recent4]

  it('trie par date', () => {
    expect(sortReviews(list, 'date_desc')).toEqual([recent4, middle5, old4])
    expect(sortReviews(list, 'date_asc')).toEqual([old4, middle5, recent4])
  })

  it('trie par note, le plus récent d’abord à note égale', () => {
    expect(sortReviews(list, 'note_desc')).toEqual([middle5, recent4, old4])
    expect(sortReviews(list, 'note_asc')).toEqual([recent4, old4, middle5])
  })

  it('ne modifie pas le tableau d’origine', () => {
    sortReviews(list, 'note_desc')
    expect(list).toEqual([old4, middle5, recent4])
  })
})

describe('filterReviews', () => {
  it('accepte plusieurs notes', () => {
    const result = filterReviews(reviews, [4, 5])
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((item) => item.rating >= 4)).toBe(true)
  })

  it('retourne tous les avis sans filtre, aucun si rien ne correspond', () => {
    expect(filterReviews(reviews, [])).toEqual(reviews)
    expect(filterReviews([review(5)], [1])).toEqual([])
  })
})

describe('paramètres d’URL', () => {
  it('lit le tri, avec une valeur par défaut', () => {
    expect(parseReviewSort('note_asc')).toBe('note_asc')
    expect(parseReviewSort('abc')).toBe('date_desc')
    expect(parseReviewSort(undefined)).toBe('date_desc')
  })

  it('lit les notes en ignorant les valeurs invalides et les doublons', () => {
    expect(parseReviewRatings('5,4,4,9,abc')).toEqual([4, 5])
    expect(parseReviewRatings('')).toEqual([])
    expect(parseReviewRatings(['4'])).toEqual([])
  })

  it('ajoute ou retire une note', () => {
    expect(toggleRating([5], 4)).toEqual([4, 5])
    expect(toggleRating([4, 5], 4)).toEqual([5])
  })

  it('omet les valeurs par défaut', () => {
    expect(toReviewQuery('note_desc', [4, 5])).toEqual({ avis_tri: 'note_desc', avis_notes: '4,5' })
    expect(toReviewQuery('date_desc', [])).toEqual({ avis_tri: undefined, avis_notes: undefined })
  })
})

describe('formatReviewDate', () => {
  it('écrit la date en français, à l’heure de Paris', () => {
    expect(formatReviewDate('2025-03-12T10:00:00.000Z')).toBe('12 mars 2025')
    expect(formatReviewDate('2025-03-11T23:30:00.000Z')).toBe('12 mars 2025')
  })

  it('ne plante pas sur une date invalide', () => {
    expect(formatReviewDate('abc')).toBe('')
  })
})
