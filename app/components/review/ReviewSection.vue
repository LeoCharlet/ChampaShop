<script setup lang="ts">
import type { Review } from '~/types/dummyjson'
import type { RatingValue, ReviewSort } from '~/types/review'

const props = defineProps<{ reviews: Review[] }>()

const route = useRoute()
const sortId = useId()

// L'URL est la source de vérité du tri et du filtre, comme pour le catalogue
const sort = computed(() => parseReviewSort(route.query.avis_tri))
const ratings = computed(() => parseReviewRatings(route.query.avis_notes))

const average = computed(() =>
  averageRating(props.reviews).toLocaleString('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }),
)
const distribution = computed(() => computeRatingDistribution(props.reviews))
const visibleReviews = computed(() =>
  sortReviews(filterReviews(props.reviews, ratings.value), sort.value),
)

/**
 * Seule l'URL change : les avis sont déjà chargés et la clé useAsyncData du produit
 * ne dépend pas de ces paramètres, donc aucun appel réseau. La route reste la même :
 * Nuxt garde la position de défilement.
 */
async function update(nextSort: ReviewSort, nextRatings: RatingValue[]): Promise<void> {
  await navigateTo(
    { query: { ...route.query, ...toReviewQuery(nextSort, nextRatings) } },
    { replace: true },
  )
}

const sortSelect = ref<HTMLSelectElement | null>(null)

async function reset(): Promise<void> {
  await update(sort.value, [])
  // Le bouton « Réinitialiser » disparaît : on garde le focus dans la section
  sortSelect.value?.focus()
}

function onSortChange(event: Event): void {
  void update(parseReviewSort((event.target as HTMLSelectElement).value), ratings.value)
}
</script>

<template>
  <section class="reviews" aria-labelledby="reviews-title">
    <h2 id="reviews-title">Avis clients</h2>

    <p v-if="reviews.length === 0">Aucun avis pour ce produit.</p>

    <template v-else>
      <p class="average">
        <strong>{{ average }}</strong> sur 5 · {{ reviews.length }} avis
      </p>

      <ReviewHistogram
        :distribution="distribution"
        :selected="ratings"
        @toggle="update(sort, toggleRating(ratings, $event))"
      />

      <div class="toolbar">
        <label :for="sortId">Trier les avis</label>
        <select :id="sortId" ref="sortSelect" :value="sort" @change="onSortChange">
          <option v-for="option in REVIEW_SORT_OPTIONS" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
        <button v-if="ratings.length > 0" type="button" class="btn btn--ghost" @click="reset">
          Réinitialiser<span class="sr-only"> le filtre par note</span>
        </button>
      </div>

      <p class="result" role="status">
        <template v-if="visibleReviews.length === 0">
          Aucun avis ne correspond aux notes choisies.
        </template>
        <template v-else>
          {{ visibleReviews.length }} avis affiché{{ visibleReviews.length > 1 ? 's' : '' }}
        </template>
      </p>

      <ul v-if="visibleReviews.length > 0" class="list">
        <li v-for="(review, index) in visibleReviews" :key="index" class="review">
          <p class="review-head">
            <strong>{{ review.reviewerName }}</strong>
            <span>
              <span class="sr-only">Note : </span>
              <span aria-hidden="true">★</span> {{ review.rating }}
              <span class="sr-only"> sur 5</span>
            </span>
          </p>
          <p>{{ review.comment }}</p>
          <p class="date">
            <time :datetime="review.date">{{ formatReviewDate(review.date) }}</time>
          </p>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.reviews {
  margin-top: 3rem;
}

.average strong {
  font-size: 1.6rem;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.toolbar label {
  font-weight: 600;
}

.toolbar select {
  padding: 0.5rem 0.7rem;
  border: 1px solid #8a8174;
  border-radius: var(--radius);
  background: var(--color-surface);
  color: inherit;
  font: inherit;
}

.list {
  display: grid;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.review {
  padding: 1rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

.review p {
  margin: 0;
}

.review .review-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.4rem;
}

.review .date {
  margin-top: 0.4rem;
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
