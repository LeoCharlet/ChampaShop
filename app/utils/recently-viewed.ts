/** Nom du cookie de l'historique (identifiants uniquement) */
export const RECENTLY_VIEWED_COOKIE = 'recently_viewed'
/** Nombre maximal de produits gardés dans l'historique */
export const RECENTLY_VIEWED_MAX = 10

function isProductId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

/**
 * Ajoute un produit en tête de l'historique.
 * Déjà présent : il remonte en tête (pas de doublon). Au-delà de `max`, le plus
 * ancien (en fin de liste) sort.
 */
export function pushRecentlyViewed(ids: number[], id: number, max = RECENTLY_VIEWED_MAX): number[] {
  if (!isProductId(id)) return ids.slice(0, max)
  return [id, ...ids.filter((item) => item !== id)].slice(0, max)
}

/**
 * Lit le cookie (valeur non fiable : modifiable à la main).
 *
 * useCookie décode déjà le JSON ; s'il est invalide, on reçoit la chaîne brute,
 * qu'on tente de relire ici. Tout ce qui n'est pas un tableau donne une liste
 * vide ; dans un tableau, les valeurs non numériques et les doublons sont
 * ignorés. Ne lève jamais d'erreur : la page ne doit pas planter.
 */
export function parseRecentlyViewedCookie(raw: unknown): number[] {
  let value: unknown = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return []
    }
  }
  if (!Array.isArray(value)) return []

  const ids: number[] = []
  for (const item of value) {
    if (ids.length >= RECENTLY_VIEWED_MAX) break
    if (isProductId(item) && !ids.includes(item)) ids.push(item)
  }
  return ids
}
