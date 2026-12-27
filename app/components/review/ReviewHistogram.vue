<script setup lang="ts">
import type { RatingDistribution, RatingValue } from '~/types/review'

const props = defineProps<{
  distribution: RatingDistribution
  /** Notes actuellement filtrées */
  selected: RatingValue[]
}>()

const emit = defineEmits<{ toggle: [rating: RatingValue] }>()

// Unités du viewBox (pas des pixels) : le SVG s'adapte à la largeur disponible
const WIDTH = 400
const ROW_HEIGHT = 36
const BAR_X = 44
const BAR_WIDTH = 240
const BAR_HEIGHT = 16
const HEIGHT = ROW_HEIGHT * RATING_VALUES.length

const titleId = useId()
const descId = useId()

const rows = computed(() =>
  RATING_VALUES.map((rating, index) => {
    const { count, percent } = props.distribution[rating]
    return {
      rating,
      count,
      percent,
      middle: index * ROW_HEIGHT + ROW_HEIGHT / 2,
      barWidth: (BAR_WIDTH * percent) / 100,
      label: `${rating} étoile${rating > 1 ? 's' : ''} : ${count} avis (${percent} %)`,
      pressed: props.selected.includes(rating),
    }
  }),
)
const description = computed(() => rows.value.map((row) => row.label).join(', '))
</script>

<template>
  <div class="histogram">
    <svg
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      role="img"
      :aria-labelledby="`${titleId} ${descId}`"
      class="chart"
    >
      <title :id="titleId">Répartition des avis par note</title>
      <desc :id="descId">{{ description }}</desc>
      <g v-for="row in rows" :key="row.rating" :class="{ active: row.pressed }">
        <text x="6" :y="row.middle" dominant-baseline="central">{{ row.rating }} ★</text>
        <rect
          class="track"
          :x="BAR_X"
          :y="row.middle - BAR_HEIGHT / 2"
          :width="BAR_WIDTH"
          :height="BAR_HEIGHT"
          rx="4"
        />
        <rect
          class="bar"
          :x="BAR_X"
          :y="row.middle - BAR_HEIGHT / 2"
          :width="row.barWidth"
          :height="BAR_HEIGHT"
          rx="4"
        />
        <text :x="WIDTH - 6" :y="row.middle" text-anchor="end" dominant-baseline="central">
          {{ row.count }} ({{ row.percent }} %)
        </text>
      </g>
    </svg>

    <!-- Vrais boutons posés sur les barres : clavier, focus et aria-pressed natifs -->
    <div class="hits" role="group" aria-label="Filtrer les avis par note">
      <button
        v-for="row in rows"
        :key="row.rating"
        type="button"
        class="hit"
        :aria-pressed="row.pressed"
        :aria-label="row.label"
        @click="emit('toggle', row.rating)"
      />
    </div>
  </div>
</template>

<style scoped>
.histogram {
  position: relative;
  max-width: 30rem;
  color: var(--color-text);
}

.chart {
  display: block;
  width: 100%;
  height: auto;
}

/* Couleurs héritées des variables du site : le graphique suit le thème de la page */
.chart text {
  fill: currentColor;
  font-size: 14px;
}

.track {
  fill: currentColor;
  opacity: 0.12;
}

.bar {
  fill: var(--color-primary);
}

.active text {
  font-weight: 700;
}

.hits {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: repeat(5, 1fr);
}

.hit {
  padding: 0;
  border: 2px solid transparent;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
}

.hit:hover {
  border-color: var(--color-border);
}

.hit[aria-pressed='true'] {
  border-color: var(--color-primary);
}
</style>
