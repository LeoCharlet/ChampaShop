import type { AsyncData, NuxtError } from '#app'
import type { ComputedRef } from 'vue'
import type { ProductSummary } from '~/types/dummyjson'

/** Champs d'une carte produit : réponse ~10 fois plus légère qu'un produit complet */
const SUMMARY_FIELDS = 'title,price,discountPercentage,rating,thumbnail,category'

/**
 * Charge les produits de l'historique (rendu serveur au premier affichage).
 *
 * Stratégie : DummyJSON n'a pas de route « plusieurs produits par id ». On lance
 * un appel par produit, en parallèle (Promise.all), en limitant les champs avec
 * `select`. Au plus 10 petites requêtes, simultanées : le temps total est celui
 * de la plus lente. Charger tout le catalogue (/products?limit=0) pour en garder
 * 10 transférerait ~200 produits à chaque page.
 *
 * Un produit supprimé ou en erreur est simplement ignoré : l'historique est un
 * bonus, il ne doit jamais casser la page.
 */
export function useRecentlyViewedProducts(
  ids: ComputedRef<number[]>,
): AsyncData<ProductSummary[], NuxtError | undefined> {
  return useAsyncData(
    () => `recently-viewed:${ids.value.join(',')}`,
    async (_nuxtApp, { signal }) => {
      const results = await Promise.all(
        ids.value.map((id) =>
          $fetch<ProductSummary>(`${API_BASE}/products/${id}`, {
            query: { select: SUMMARY_FIELDS },
            signal,
          }).catch((): null => null),
        ),
      )
      return results.filter((product): product is ProductSummary => product !== null)
    },
    { default: () => [] },
  )
}
