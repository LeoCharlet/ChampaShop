import { defineStore } from 'pinia'
import type { ComputedRef } from 'vue'

const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30

interface RecentlyViewedStore {
  ids: ComputedRef<number[]>
  add: (id: number) => void
  clear: () => void
}

/**
 * Historique « Vus récemment ».
 *
 * Cookie plutôt que localStorage : il est envoyé au serveur, donc la liste est
 * dans le HTML dès le rendu serveur (pas de flash, pas d'erreur d'hydratation).
 * Un store (et non un useCookie par composant) garantit qu'au cours d'une même
 * requête serveur, la fiche produit et la liste lisent la même valeur.
 */
export const useRecentlyViewedStore = defineStore('recentlyViewed', (): RecentlyViewedStore => {
  const cookie = useCookie<unknown>(RECENTLY_VIEWED_COOKIE, {
    maxAge: THIRTY_DAYS_IN_SECONDS,
    sameSite: 'lax',
    path: '/',
    default: () => [],
  })

  const ids = computed<number[]>(() => parseRecentlyViewedCookie(cookie.value))

  // Cookie corrompu ou modifié à la main : on le réinitialise avec la valeur nettoyée
  if (JSON.stringify(cookie.value) !== JSON.stringify(ids.value)) {
    cookie.value = ids.value
  }

  function add(id: number): void {
    cookie.value = pushRecentlyViewed(ids.value, id)
  }

  function clear(): void {
    cookie.value = []
  }

  return { ids, add, clear }
})
