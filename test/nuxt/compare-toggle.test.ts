import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CompareToggle from '~/components/compare/CompareToggle.vue'

describe('CompareToggle', () => {
  beforeEach(() => {
    useCompareStore().clear()
  })

  it('bascule aria-pressed et met à jour la sélection', async () => {
    const wrapper = await mountSuspended(CompareToggle, {
      props: { productId: 7, productTitle: 'Mascara' },
    })
    const button = wrapper.find('button')
    expect(button.attributes('aria-pressed')).toBe('false')

    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(useCompareStore().ids).toEqual([7])

    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(useCompareStore().ids).toEqual([])
  })

  it('refuse un 4ᵉ produit et annonce pourquoi', async () => {
    const store = useCompareStore()
    store.replace([1, 2, 3])
    const wrapper = await mountSuspended(CompareToggle, {
      props: { productId: 4, productTitle: 'Rouge à lèvres' },
    })
    const button = wrapper.find('button')

    await button.trigger('click')
    await nextTick()
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(store.ids).toEqual([1, 2, 3])
    expect(store.announcement).toBe(COMPARE_FULL_MESSAGE)
  })

  it("donne le nom du produit aux lecteurs d'écran", async () => {
    const wrapper = await mountSuspended(CompareToggle, {
      props: { productId: 7, productTitle: 'Mascara' },
    })
    expect(wrapper.find('button').text()).toContain('Comparer')
    expect(wrapper.find('button .sr-only').text()).toBe('Mascara')
  })
})
