import type { ApiProduct, Product, Review } from '../types/dummyjson'
import type { RatingDistribution, RatingValue, ReviewSort } from '../types/review'

// Signature imposée par le sujet : le type est aussi exporté d'ici
export type { ReviewSort } from '../types/review'

/** De 5 à 1 étoile : ordre d'affichage de l'histogramme */
export const RATING_VALUES: readonly RatingValue[] = [5, 4, 3, 2, 1]
export const DEFAULT_REVIEW_SORT: ReviewSort = 'date_desc'

export const REVIEW_SORT_OPTIONS: readonly { value: ReviewSort; label: string }[] = [
  { value: 'date_desc', label: 'Plus récents' },
  { value: 'date_asc', label: 'Plus anciens' },
  { value: 'note_desc', label: 'Meilleure note' },
  { value: 'note_asc', label: 'Moins bonne note' },
]

/**
 * Retire les adresses e-mail des auteurs (RGPD). À appeler dès la réception de la
 * réponse : tout ce que renvoie useAsyncData est recopié dans le HTML, même si la
 * page ne l'affiche pas.
 */
export function withoutReviewerEmails(product: ApiProduct): Product {
  return {
    ...product,
    reviews: product.reviews.map(({ rating, comment, date, reviewerName }) => ({
      rating,
      comment,
      date,
      reviewerName,
    })),
  }
}

/** Note moyenne des avis, 0 s'il n'y en a aucun */
export function averageRating(reviews: Review[]): number {
  if (reviews.length === 0) return 0
  return reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
}

/**
 * Répartition des avis par note. Les pourcentages sont entiers et totalisent
 * toujours 100 %, grâce à la méthode du plus fort reste :
 * 1. on arrondit chaque pourcentage à l'entier inférieur ;
 * 2. on distribue les points manquants, un par un, aux plus grands restes.
 * Exemple : 3 notes différentes -> 33,33 % chacune -> 34 + 33 + 33 (et pas 99).
 * À reste égal, la meilleure note est servie en premier (résultat déterministe).
 * Les restes sont calculés en entiers (modulo) pour éviter les erreurs de virgule.
 */
export function computeRatingDistribution(reviews: Review[]): RatingDistribution {
  const distribution: RatingDistribution = {
    1: { count: 0, percent: 0 },
    2: { count: 0, percent: 0 },
    3: { count: 0, percent: 0 },
    4: { count: 0, percent: 0 },
    5: { count: 0, percent: 0 },
  }
  for (const value of RATING_VALUES) {
    distribution[value].count = reviews.filter((review) => review.rating === value).length
  }

  const total = RATING_VALUES.reduce((sum, value) => sum + distribution[value].count, 0)
  if (total === 0) return distribution

  let missing = 100
  for (const value of RATING_VALUES) {
    distribution[value].percent = Math.floor((distribution[value].count * 100) / total)
    missing -= distribution[value].percent
  }

  const remainder = (value: RatingValue): number => (distribution[value].count * 100) % total
  const byRemainder = [...RATING_VALUES].sort((a, b) => remainder(b) - remainder(a))
  for (const value of byRemainder.slice(0, missing)) distribution[value].percent++
  return distribution
}

/** Trie sans modifier le tableau d'origine. À note égale, le plus récent d'abord. */
export function sortReviews(reviews: Review[], sort: ReviewSort): Review[] {
  const newestFirst = (a: Review, b: Review): number => Date.parse(b.date) - Date.parse(a.date)
  const comparators: Record<ReviewSort, (a: Review, b: Review) => number> = {
    date_desc: newestFirst,
    date_asc: (a, b) => newestFirst(b, a),
    note_desc: (a, b) => b.rating - a.rating || newestFirst(a, b),
    note_asc: (a, b) => a.rating - b.rating || newestFirst(a, b),
  }
  return [...reviews].sort(comparators[sort])
}

/** Garde les avis dont la note est dans `ratings`. Aucune note choisie : tous les avis. */
export function filterReviews(reviews: Review[], ratings: number[]): Review[] {
  if (ratings.length === 0) return [...reviews]
  return reviews.filter((review) => ratings.includes(review.rating))
}

// ---------- Paramètres d'URL (?avis_tri=note_desc&avis_notes=4,5) ----------

/** Lit `avis_tri` ; une valeur inconnue donne le tri par défaut */
export function parseReviewSort(raw: unknown): ReviewSort {
  return REVIEW_SORT_OPTIONS.find((option) => option.value === raw)?.value ?? DEFAULT_REVIEW_SORT
}

/** Lit `avis_notes` ("4,5") : valeurs invalides et doublons ignorés, ordre croissant */
export function parseReviewRatings(raw: unknown): RatingValue[] {
  if (typeof raw !== 'string') return []
  const tokens = raw.split(',').map((token) => token.trim())
  return RATING_VALUES.filter((value) => tokens.includes(String(value))).reverse()
}

/** Ajoute la note au filtre, ou la retire si elle y est déjà */
export function toggleRating(ratings: RatingValue[], rating: RatingValue): RatingValue[] {
  return ratings.includes(rating)
    ? ratings.filter((value) => value !== rating)
    : [...ratings, rating].sort((a, b) => a - b)
}

/** Paramètres d'URL des avis. Les valeurs par défaut sont omises (undefined). */
export function toReviewQuery(
  sort: ReviewSort,
  ratings: RatingValue[],
): { avis_tri?: string; avis_notes?: string } {
  return {
    avis_tri: sort === DEFAULT_REVIEW_SORT ? undefined : sort,
    avis_notes: ratings.length > 0 ? ratings.join(',') : undefined,
  }
}

// Fuseau fixe : le serveur (UTC) et le navigateur doivent écrire la même date
const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeZone: 'Europe/Paris',
})

/** "2025-03-12T10:00:00Z" -> "12 mars 2025" ; chaîne vide si la date est invalide */
export function formatReviewDate(date: string): string {
  const time = Date.parse(date)
  return Number.isNaN(time) ? '' : dateFormatter.format(time)
}
