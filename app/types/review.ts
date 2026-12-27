/** Note possible d'un avis */
export type RatingValue = 1 | 2 | 3 | 4 | 5

/** Tri des avis (valeur du paramètre d'URL `avis_tri`) */
export type ReviewSort = 'date_desc' | 'date_asc' | 'note_desc' | 'note_asc'

/** Nombre et pourcentage d'avis pour une note */
export interface RatingShare {
  count: number
  percent: number
}

export type RatingDistribution = Record<RatingValue, RatingShare>
