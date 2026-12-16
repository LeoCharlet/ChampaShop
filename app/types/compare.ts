import type { Product } from './dummyjson'

/** Champs d'un produit utiles au tableau comparatif (chargés avec `select`) */
export type CompareProduct = Pick<
  Product,
  | 'id'
  | 'title'
  | 'price'
  | 'discountPercentage'
  | 'rating'
  | 'availabilityStatus'
  | 'stock'
  | 'brand'
  | 'category'
  | 'weight'
  | 'dimensions'
  | 'warrantyInformation'
  | 'shippingInformation'
  | 'thumbnail'
>

/** Résultat d'un ajout / retrait dans la sélection */
export interface CompareToggleResult {
  ids: number[]
  /** true si l'ajout a été refusé (comparateur plein) */
  rejected: boolean
}

/** Chargement d'un produit à comparer : un échec n'empêche pas d'afficher les autres */
export type CompareFetchResult =
  | { id: number; status: 'ok'; product: CompareProduct }
  | { id: number; status: 'not-found' }
  | { id: number; status: 'error' }

/** Caractéristiques affichées en lignes du tableau (hors image et titre) */
export type CompareRowKey =
  | 'price'
  | 'discount'
  | 'rating'
  | 'availability'
  | 'brand'
  | 'category'
  | 'weight'
  | 'dimensions'
  | 'warranty'
  | 'shipping'

export interface CompareCell {
  text: string
  /** Meilleure valeur de la ligne (prix le plus bas, note ou stock le plus haut) */
  best: boolean
}

export interface CompareRow {
  key: CompareRowKey
  label: string
  cells: CompareCell[]
  /** Libellé texte de la meilleure valeur (« Meilleur prix »…), null si ligne non comparable */
  bestLabel: string | null
  /** true si toutes les valeurs sont identiques (masquée par « uniquement les différences ») */
  identical: boolean
}
