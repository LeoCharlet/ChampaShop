import type {
  CompareCell,
  CompareProduct,
  CompareRow,
  CompareRowKey,
  CompareToggleResult,
} from '../types/compare'
import { formatPrice } from './format'

/** Nombre maximal de produits comparés */
export const COMPARE_MAX = 3
/** Nom du cookie de la sélection (identifiants uniquement) */
export const COMPARE_COOKIE = 'compare'
/** Message annoncé quand on tente d'ajouter un 4ᵉ produit */
export const COMPARE_FULL_MESSAGE =
  'Comparateur plein : retirez un produit pour en ajouter un autre'

/** Un identifiant valide : entier strictement positif */
function toId(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return toId(Number(value.trim()))
  }
  return null
}

/** Découpe "3,17,42" en morceaux ; un tableau (?ids=1&ids=2 ou cookie) est aplati */
function tokens(raw: unknown): unknown[] {
  if (typeof raw === 'string') return raw.split(',')
  if (Array.isArray(raw))
    return raw.flatMap((item) => (typeof item === 'string' ? item.split(',') : [item]))
  if (typeof raw === 'number') return [raw]
  return []
}

/**
 * Lit une sélection non fiable (paramètre d'URL ou cookie).
 * Ignore les valeurs non numériques, les doublons (le premier gagne) et
 * tout ce qui dépasse `max`. Ne lève jamais d'erreur.
 */
export function parseCompareIds(raw: unknown, max = COMPARE_MAX): number[] {
  const ids: number[] = []
  for (const token of tokens(raw)) {
    if (ids.length >= max) break
    const id = toId(token)
    if (id !== null && !ids.includes(id)) ids.push(id)
  }
  return ids
}

/**
 * Bouton bascule : retire le produit s'il est déjà sélectionné, sinon l'ajoute
 * à la fin. Comparateur plein : rien n'est ajouté et `rejected` vaut true.
 */
export function toggleCompare(ids: number[], id: number, max = COMPARE_MAX): CompareToggleResult {
  if (ids.includes(id)) return { ids: ids.filter((item) => item !== id), rejected: false }
  if (ids.length >= max) return { ids: [...ids], rejected: true }
  return { ids: [...ids, id], rejected: false }
}

/** Même sélection, quel que soit l'ordre (sert à comparer cookie et URL) */
export function isSameSelection(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id))
}

/**
 * Après le retrait de l'élément `removedIndex` d'une liste de `length` boutons,
 * indique quel bouton doit recevoir le focus : le suivant (qui prend sa place),
 * ou le précédent si on a retiré le dernier. null si la liste est maintenant
 * vide : le focus doit aller sur un élément stable (titre, contenu principal).
 */
export function focusIndexAfterRemoval(length: number, removedIndex: number): number | null {
  const remaining = length - 1
  if (remaining <= 0) return null
  return Math.min(Math.max(removedIndex, 0), remaining - 1)
}

/** Valeur du paramètre `ids` de l'URL ; null si la sélection est vide */
export function toCompareParam(ids: number[]): string | null {
  return ids.length > 0 ? ids.join(',') : null
}

// ---------- Tableau comparatif ----------

const numberFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
/** Note sur 5 avec une décimale, comme sur les cartes du catalogue */
const ratingFormatter = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const AVAILABILITY_LABELS: Record<string, string> = {
  'In Stock': 'En stock',
  'Low Stock': 'Stock faible',
  'Out of Stock': 'Rupture de stock',
}

function formatDiscount(percentage: number): string {
  const rounded = Math.round(percentage)
  return rounded > 0 ? `-${rounded} %` : 'Aucune'
}

function formatAvailability(product: CompareProduct): string {
  const status = AVAILABILITY_LABELS[product.availabilityStatus] ?? product.availabilityStatus
  return `${status} (${product.stock} en stock)`
}

function formatDimensions(product: CompareProduct): string {
  const { width, height, depth } = product.dimensions
  return [width, height, depth].map((value) => numberFormatter.format(value)).join(' × ')
}

/** "Meilleure" valeur d'une ligne comparable : plus petite ou plus grande */
interface BestRule {
  label: string
  value: (product: CompareProduct) => number
  prefer: 'min' | 'max'
}

interface RowDefinition {
  key: CompareRowKey
  label: string
  text: (product: CompareProduct) => string
  best?: BestRule
}

const ROWS: readonly RowDefinition[] = [
  {
    key: 'price',
    label: 'Prix',
    text: (p) => formatPrice(p.price),
    best: { label: 'Meilleur prix', value: (p) => p.price, prefer: 'min' },
  },
  { key: 'discount', label: 'Remise', text: (p) => formatDiscount(p.discountPercentage) },
  {
    key: 'rating',
    label: 'Note',
    text: (p) => `${ratingFormatter.format(p.rating)} / 5`,
    best: { label: 'Meilleure note', value: (p) => p.rating, prefer: 'max' },
  },
  {
    key: 'availability',
    label: 'Disponibilité',
    text: formatAvailability,
    best: { label: 'Plus de stock', value: (p) => p.stock, prefer: 'max' },
  },
  { key: 'brand', label: 'Marque', text: (p) => p.brand ?? '—' },
  { key: 'category', label: 'Catégorie', text: (p) => p.category },
  { key: 'weight', label: 'Poids', text: (p) => numberFormatter.format(p.weight) },
  { key: 'dimensions', label: 'Dimensions (l × h × p)', text: formatDimensions },
  { key: 'warranty', label: 'Garantie', text: (p) => p.warrantyInformation },
  { key: 'shipping', label: 'Livraison', text: (p) => p.shippingInformation },
]

/**
 * Indices des produits ayant la meilleure valeur. Aucun si on compare moins de
 * 2 produits ou si toutes les valeurs sont égales : rien ne se démarque.
 */
function bestIndexes(products: CompareProduct[], rule: BestRule): Set<number> {
  const values = products.map(rule.value)
  const target = rule.prefer === 'min' ? Math.min(...values) : Math.max(...values)
  if (products.length < 2 || values.every((value) => value === target)) return new Set()
  return new Set(values.flatMap((value, index) => (value === target ? [index] : [])))
}

/** Construit les lignes du tableau comparatif (une cellule par produit, dans l'ordre) */
export function buildCompareRows(products: CompareProduct[]): CompareRow[] {
  return ROWS.map((row) => {
    const best = row.best ? bestIndexes(products, row.best) : new Set<number>()
    const cells: CompareCell[] = products.map((product, index) => ({
      text: row.text(product),
      best: best.has(index),
    }))
    const identical = products.length >= 2 && cells.every((cell) => cell.text === cells[0]?.text)
    return { key: row.key, label: row.label, cells, bestLabel: row.best?.label ?? null, identical }
  })
}

/** Option « Afficher uniquement les différences » */
export function filterCompareRows(rows: CompareRow[], onlyDifferences: boolean): CompareRow[] {
  return onlyDifferences ? rows.filter((row) => !row.identical) : rows
}
