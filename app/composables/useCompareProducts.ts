import type { AsyncData, NuxtError } from '#app'
import type { ComputedRef } from 'vue'
import type { CompareFetchResult, CompareProduct } from '~/types/compare'

/** On ne charge que les champs affichés dans le tableau (réponse plus légère) */
const COMPARE_FIELDS = [
  'title',
  'price',
  'discountPercentage',
  'rating',
  'availabilityStatus',
  'stock',
  'brand',
  'category',
  'weight',
  'dimensions',
  'warrantyInformation',
  'shippingInformation',
  'thumbnail',
].join(',')

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 404
  )
}

/**
 * Charge en parallèle les produits à comparer (rendu serveur au premier affichage).
 *
 * DummyJSON n'a pas de route « plusieurs produits par id » : un appel par produit,
 * lancés ensemble. Chaque appel est rattrapé individuellement : un produit
 * inexistant (404) ou en erreur n'empêche pas d'afficher les autres.
 *
 * La clé dépend des ids : changer la sélection relance le chargement.
 */
export function useCompareProducts(
  ids: ComputedRef<number[]>,
  keyPrefix: string,
): AsyncData<CompareFetchResult[], NuxtError | undefined> {
  return useAsyncData(
    () => `${keyPrefix}:${ids.value.join(',')}`,
    (_nuxtApp, { signal }) =>
      Promise.all(
        ids.value.map((id): Promise<CompareFetchResult> =>
          $fetch<CompareProduct>(`${API_BASE}/products/${id}`, {
            query: { select: COMPARE_FIELDS },
            signal,
          }).then(
            (product): CompareFetchResult => ({ id, status: 'ok', product }),
            (error: unknown): CompareFetchResult =>
              isNotFound(error) ? { id, status: 'not-found' } : { id, status: 'error' },
          ),
        ),
      ),
    { default: () => [] },
  )
}
