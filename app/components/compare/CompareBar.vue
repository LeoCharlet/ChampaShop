<script setup lang="ts">
import type { CompareProduct } from '~/types/compare'

const compare = useCompareStore()
const route = useRoute()

const ids = computed(() => compare.ids)
const { data: results } = useCompareProducts(ids, 'compare-bar')

/** Miniature et titre de chaque produit sélectionné (dans l'ordre de la sélection) */
const items = computed(() =>
  compare.ids.map((id) => {
    const result = results.value.find((item) => item.id === id)
    const product: CompareProduct | null = result?.status === 'ok' ? result.product : null
    return { id, title: product?.title ?? `Produit n° ${id}`, thumbnail: product?.thumbnail }
  }),
)

const compareLink = computed(() => ({
  path: '/comparer',
  query: { ids: toCompareParam(compare.ids) ?? undefined },
}))

// Inutile d'afficher la barre sur la page du comparateur elle-même
const visible = computed(() => compare.count > 0 && route.path !== '/comparer')
</script>

<template>
  <div class="compare-bar-root">
    <!-- Toujours présent dans le DOM pour que les messages soient bien annoncés -->
    <p class="sr-only" aria-live="polite" aria-atomic="true">{{ compare.announcement }}</p>

    <aside v-if="visible" class="compare-bar" aria-label="Comparateur">
      <div class="container bar-inner">
        <ul class="thumbs">
          <li v-for="item in items" :key="item.id" class="thumb">
            <img v-if="item.thumbnail" :src="item.thumbnail" alt="" width="48" height="48" />
            <span class="thumb-title">{{ item.title }}</span>
            <button
              type="button"
              class="remove"
              :aria-label="`Retirer ${item.title} du comparateur`"
              @click="compare.remove(item.id)"
            >
              ×
            </button>
          </li>
        </ul>
        <NuxtLink :to="compareLink" class="btn">
          Comparer ({{ compare.count }}/{{ COMPARE_MAX }})
        </NuxtLink>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.compare-bar {
  position: sticky;
  bottom: 0;
  z-index: 5;
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
  box-shadow: 0 -2px 8px rgb(0 0 0 / 0.08);
}

.bar-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block: 0.6rem;
}

.thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 0;
}

.thumb {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  max-width: 16rem;
}

.thumb img {
  width: 48px;
  height: 48px;
  object-fit: contain;
  background: #f1ede6;
  border-radius: 6px;
}

.thumb-title {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 0.9rem;
}

.remove {
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
}

.remove:hover,
.remove:focus-visible {
  background: var(--color-border);
}

@media (max-width: 640px) {
  .thumb-title {
    display: none;
  }
}
</style>
