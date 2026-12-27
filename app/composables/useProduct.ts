import type { AsyncData, NuxtError } from '#app'
import type { ApiProduct, Product } from '~/types/dummyjson'

/**
 * Charge un produit par son identifiant (rendu côté serveur).
 * Les adresses e-mail des avis sont retirées avant que la réponse soit recopiée
 * dans le HTML.
 */
export function useProduct(id: number): AsyncData<Product | undefined, NuxtError | undefined> {
  return useAsyncData(`product:${id}`, async (_nuxtApp, { signal }) =>
    withoutReviewerEmails(await $fetch<ApiProduct>(`${API_BASE}/products/${id}`, { signal })),
  )
}
