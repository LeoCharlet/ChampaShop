<script setup lang="ts">
import type { CompareProduct } from '~/types/compare'

const route = useRoute()
const compare = useCompareStore()

// L'URL est la source de vérité : la page affiche ?ids=…, jamais le cookie
const ids = computed(() => parseCompareIds(route.query.ids))
// await : le rendu serveur attend les produits (HTML complet, même sans JavaScript)
const { data: results, status } = await useCompareProducts(ids, 'compare-page')

const products = computed<CompareProduct[]>(() =>
  results.value.flatMap((result) => (result.status === 'ok' ? [result.product] : [])),
)
/** Produits en erreur réseau : on le signale, sans bloquer les autres */
const failedIds = computed(() =>
  results.value.filter((result) => result.status === 'error').map((result) => result.id),
)

/** Écrit la sélection dans l'URL sans créer d'entrée d'historique */
async function setUrlIds(next: number[]): Promise<void> {
  const param = toCompareParam(next)
  await navigateTo({ path: '/comparer', query: param ? { ids: param } : {} }, { replace: true })
}

// Normalisation de l'URL : ids invalides, en double ou au-delà de 3 (?ids=abc,5,5,1,2,3)
const rawParam = route.query.ids
const normalized = toCompareParam(ids.value)
if (rawParam !== undefined && rawParam !== normalized) {
  await setUrlIds(ids.value)
}

// Ids inexistants (404) : retirés de l'URL une fois les produits chargés.
// On ne retire que des ids qui ont vraiment répondu 404 (jamais un produit en erreur réseau).
const notFoundIds = computed(() =>
  results.value.filter((result) => result.status === 'not-found').map((result) => result.id),
)
async function dropNotFound(): Promise<void> {
  const next = ids.value.filter((id) => !notFoundIds.value.includes(id))
  if (next.length !== ids.value.length) await setUrlIds(next)
}
await dropNotFound()
watch(notFoundIds, dropNotFound)

// La sélection du visiteur (cookie) n'est jamais écrasée sans son accord
const differsFromSelection = computed(
  () => ids.value.length > 0 && !isSameSelection(ids.value, compare.ids),
)
function useThisSelection(): void {
  compare.replace(ids.value)
}

// Focus clavier après un retrait : jamais perdu sur <body>
const heading = ref<HTMLHeadingElement | null>(null)
/** Conteneur du tableau : on y lit les boutons « Retirer » dans l'ordre du DOM */
const tableContainer = ref<HTMLElement | null>(null)

/** Attend la fin du rechargement des produits (la clé useAsyncData change avec l'URL) */
async function waitForProducts(): Promise<void> {
  await nextTick()
  if (status.value === 'pending') {
    await new Promise<void>((resolve) => {
      const stop = watch(status, (value) => {
        if (value !== 'pending') {
          stop()
          resolve()
        }
      })
    })
  }
  await nextTick()
}

/** Retirer une colonne : on modifie l'URL, et le cookie seulement si c'est sa sélection */
async function removeProduct(id: number): Promise<void> {
  const removedIndex = products.value.findIndex((product) => product.id === id)
  const columnCount = products.value.length
  const next = ids.value.filter((item) => item !== id)
  const message = `Produit retiré de la comparaison (${next.length}/${COMPARE_MAX}).`
  if (isSameSelection(ids.value, compare.ids)) compare.replace(next, message)
  else compare.announce(message)
  await setUrlIds(next)

  await waitForProducts()
  const target = focusIndexAfterRemoval(columnCount, removedIndex)
  const buttons = tableContainer.value?.querySelectorAll<HTMLButtonElement>('button.remove')
  const button = target === null ? undefined : buttons?.[target]
  if (button) button.focus()
  else heading.value?.focus()
}

// Tableau
const onlyDifferences = ref(false)
const rows = computed(() =>
  filterCompareRows(buildCompareRows(products.value), onlyDifferences.value),
)

// Copier le lien (Clipboard API, avec solution de repli)
const copyMessage = ref('')
const showFallback = ref(false)
const shareUrl = ref('')
const fallbackInput = ref<HTMLInputElement | null>(null)

async function copyLink(): Promise<void> {
  const url = window.location.href
  shareUrl.value = url
  try {
    if (!navigator.clipboard) throw new Error('Clipboard API indisponible')
    await navigator.clipboard.writeText(url)
    showFallback.value = false
    copyMessage.value = 'Lien copié dans le presse-papiers.'
  } catch {
    // Contexte non sécurisé, permission refusée… : on affiche le lien à copier à la main
    showFallback.value = true
    copyMessage.value = 'Copie automatique impossible : copiez le lien ci-dessous.'
    await nextTick()
    fallbackInput.value?.select()
  }
}

useSeoMeta({
  title: 'Comparateur',
  description: 'Comparez jusqu’à 3 produits ChampaShop côte à côte.',
})
</script>

<template>
  <section class="compare-page">
    <h1 ref="heading" tabindex="-1">Comparateur</h1>

    <div v-if="ids.length === 0" class="feedback">
      <p>Aucun produit à comparer.</p>
      <p v-if="compare.count > 0">
        <NuxtLink :to="{ path: '/comparer', query: { ids: toCompareParam(compare.ids) } }">
          Voir ma sélection ({{ compare.count }}/{{ COMPARE_MAX }})
        </NuxtLink>
      </p>
      <NuxtLink to="/produits" class="btn">Parcourir le catalogue</NuxtLink>
    </div>

    <template v-else>
      <div v-if="differsFromSelection" class="notice" role="region" aria-label="Sélection partagée">
        <p v-if="compare.count === 0">Ce lien contient une sélection, la vôtre est vide.</p>
        <p v-else>
          Cette comparaison est différente de votre sélection ({{ compare.count }}/{{
            COMPARE_MAX
          }}).
        </p>
        <button type="button" class="btn btn--ghost" @click="useThisSelection">
          Remplacer ma sélection par celle-ci
        </button>
      </div>

      <div class="toolbar">
        <label class="toggle-diff">
          <input v-model="onlyDifferences" type="checkbox" />
          Afficher uniquement les différences
        </label>
        <button type="button" class="btn btn--ghost" @click="copyLink">Copier le lien</button>
      </div>
      <p class="copy-status" role="status">{{ copyMessage }}</p>
      <p v-if="showFallback">
        <label for="share-url">Lien de la comparaison</label>
        <input id="share-url" ref="fallbackInput" class="share-url" readonly :value="shareUrl" />
      </p>

      <p v-if="status === 'pending'" role="status">Chargement des produits…</p>
      <p v-for="id in failedIds" :key="id" class="error" role="alert">
        Le produit n° {{ id }} n'a pas pu être chargé. Les autres produits restent affichés.
      </p>

      <div v-if="products.length > 0" ref="tableContainer" class="table-scroll">
        <table class="compare-table">
          <caption>
            Comparaison de
            {{
              products.length
            }}
            produit{{
              products.length > 1 ? 's' : ''
            }}
          </caption>
          <thead>
            <tr>
              <td class="corner"></td>
              <th v-for="product in products" :key="product.id" scope="col">
                <NuxtLink :to="`/produits/${product.id}`">{{ product.title }}</NuxtLink>
                <button
                  type="button"
                  class="remove"
                  :aria-label="`Retirer ${product.title} de la comparaison`"
                  @click="removeProduct(product.id)"
                >
                  Retirer
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Image</th>
              <td v-for="product in products" :key="product.id">
                <img :src="product.thumbnail" alt="" width="120" height="120" />
              </td>
            </tr>
            <tr v-for="row in rows" :key="row.key">
              <th scope="row">{{ row.label }}</th>
              <td v-for="(cell, index) in row.cells" :key="index" :class="{ best: cell.best }">
                {{ cell.text }}
                <strong v-if="cell.best" class="best-label">{{ row.bestLabel }}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="onlyDifferences && rows.length === 0">
        Ces produits ont les mêmes caractéristiques (hors image).
      </p>
    </template>
  </section>
</template>

<style scoped>
.compare-page {
  /* La page ne déborde jamais : seul le tableau défile horizontalement */
  min-width: 0;
  max-width: 100%;
}

h1 {
  margin-top: 0;
}

h1:focus {
  outline: none;
}

.feedback {
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  padding: 3rem 1rem;
  text-align: center;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

.feedback p {
  margin: 0;
}

.notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  background: #fff8e6;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius);
}

.notice p {
  margin: 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.toggle-diff {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}

.toggle-diff input {
  width: 1.1rem;
  height: 1.1rem;
}

.copy-status {
  min-height: 1.5rem;
  margin: 0.5rem 0;
  font-weight: 600;
}

.share-url {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.4rem;
  font: inherit;
}

.error {
  color: var(--color-danger);
}

.table-scroll {
  max-width: 100%;
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface);
}

.compare-table {
  width: 100%;
  min-width: 36rem;
  border-collapse: separate;
  border-spacing: 0;
}

.compare-table caption {
  padding: 0.75rem;
  text-align: left;
  font-weight: 700;
}

.compare-table th,
.compare-table td {
  padding: 0.6rem 0.75rem;
  border-top: 1px solid var(--color-border);
  text-align: left;
  vertical-align: top;
}

.compare-table thead th {
  min-width: 10rem;
}

.compare-table thead th a {
  display: block;
  margin-bottom: 0.4rem;
}

/* Première colonne figée pendant le défilement horizontal */
.compare-table th[scope='row'],
.compare-table .corner {
  position: sticky;
  left: 0;
  z-index: 1;
  min-width: 8rem;
  background: var(--color-surface);
  box-shadow: 1px 0 0 var(--color-border);
}

.compare-table img {
  width: 120px;
  height: 120px;
  object-fit: contain;
  background: #f1ede6;
  border-radius: 6px;
}

.best {
  background: #eef7ee;
}

.best-label {
  display: block;
  margin-top: 0.2rem;
  color: #1d5e20;
  font-size: 0.85rem;
}

.remove {
  padding: 0.2rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

@media (max-width: 640px) {
  .compare-table th[scope='row'],
  .compare-table .corner {
    min-width: 6.5rem;
    max-width: 6.5rem;
  }
}
</style>
