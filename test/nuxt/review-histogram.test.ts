import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ReviewHistogram from '~/components/review/ReviewHistogram.vue'
import type { RatingDistribution } from '~/types/review'

const distribution: RatingDistribution = {
  5: { count: 2, percent: 50 },
  4: { count: 1, percent: 25 },
  3: { count: 1, percent: 25 },
  2: { count: 0, percent: 0 },
  1: { count: 0, percent: 0 },
}

describe('ReviewHistogram', () => {
  it('dessine 5 barres proportionnelles et un équivalent textuel', async () => {
    const chart = await mountSuspended(ReviewHistogram, { props: { distribution, selected: [] } })
    const widths = chart.findAll('rect.bar').map((bar) => Number(bar.attributes('width')))
    expect(widths).toEqual([120, 60, 60, 0, 0])
    expect(chart.get('svg').attributes('width')).toBeUndefined()
    expect(chart.get('svg').attributes('role')).toBe('img')
    expect(chart.get('desc').text()).toContain('5 étoiles : 2 avis (50 %)')
  })

  it('utilise de vrais boutons qui portent leur état', async () => {
    const chart = await mountSuspended(ReviewHistogram, { props: { distribution, selected: [4] } })
    const buttons = chart.findAll('button')
    expect(buttons.map((button) => button.attributes('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
      'false',
    ])
    await buttons[0]?.trigger('click')
    expect(chart.emitted('toggle')).toEqual([[5]])
  })
})
