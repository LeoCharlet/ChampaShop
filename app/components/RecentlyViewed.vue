<script setup lang="ts">
const props = defineProps<{
  /** Produit à ne pas afficher (celui de la fiche en cours) */
  excludeId?: number
}>()

const history = useRecentlyViewedStore()
const ids = computed(() => history.ids.filter((id) => id !== props.excludeId))
const { data: products } = useRecentlyViewedProducts(ids)

const clearMessage = ref('')

/**
 * Le bouton disparaît avec la liste : sans ça, le focus clavier retomberait sur
 * <body>. On le place sur le contenu principal du layout (<main id="contenu">,
 * déjà focusable grâce à tabindex="-1").
 */
async function clearHistory(): Promise<void> {
  history.clear()
  clearMessage.value = 'Historique effacé.'
  await nextTick()
  document.getElementById('contenu')?.focus()
}
</script>

<template>
  <div>
    <section v-if="products.length > 0" class="recently-viewed" aria-labelledby="recently-title">
      <div class="head">
        <h2 id="recently-title">Vus récemment</h2>
        <button type="button" class="btn btn--ghost" @click="clearHistory">
          Effacer l'historique
        </button>
      </div>
      <ul class="grid">
        <li v-for="product in products" :key="product.id">
          <ProductCard :product="product" />
        </li>
      </ul>
    </section>
    <p class="sr-only" role="status">{{ clearMessage }}</p>
  </div>
</template>

<style scoped>
.recently-viewed {
  margin-top: 3rem;
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.head h2 {
  margin: 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
