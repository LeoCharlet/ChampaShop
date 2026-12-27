import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import CheckoutAddressStep from '~/components/checkout/CheckoutAddressStep.vue'
import { useCartStore } from '~/stores/cart'
import { useCheckoutStore } from '~/stores/checkout'

const { fetchMock } = vi.hoisted(() => ({
  fetchMock: vi.fn<(url: string, options?: { body?: unknown }) => Promise<unknown>>(),
}))
mockNuxtImport('$fetch', () => fetchMock)

const order = {
  lines: [{ productId: 1, category: 'beauty', unitPriceCents: 999, quantity: 2 }],
  totalCents: 2488,
  payment: 'virement' as const,
}

beforeEach(() => {
  fetchMock.mockReset()
  useCheckoutStore().start(Math.random())
  useCartStore().clear()
})

describe('formulaire des coordonnées', () => {
  it('place le focus sur le récapitulatif et relie chaque erreur à son champ', async () => {
    const step = await mountSuspended(CheckoutAddressStep, { attachTo: document.body })
    await step.get('form').trigger('submit')
    await flushPromises()

    const links = step.findAll('.summary a')
    expect(document.activeElement).toBe(step.get('.summary').element)
    expect(links).toHaveLength(5)
    const field = step.get('#postalCode')
    expect(field.attributes('aria-invalid')).toBe('true')
    expect(field.attributes('aria-describedby')).toBe('postalCode-hint postalCode-error')

    await links[2]?.trigger('click')
    expect(document.activeElement).toBe(field.element)
    expect(step.emitted('done')).toBeUndefined()
    step.unmount()
  })
})

describe('envoi de la commande', () => {
  it('enregistre le numéro puis vide le panier', async () => {
    fetchMock.mockResolvedValue({ id: 209 })
    useCartStore().add(1, 10, 2)
    await useCheckoutStore().placeOrder(order)
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/carts/add')
    expect(fetchMock.mock.calls[0]?.[1]?.body).toMatchObject({ products: [{ id: 1, quantity: 2 }] })
    expect(useCheckoutStore().order?.id).toBe(209)
    expect(useCartStore().items).toEqual([])
  })

  it('conserve le panier en cas d’erreur', async () => {
    fetchMock.mockRejectedValue(new Error('réseau'))
    useCartStore().add(1, 10, 2)
    await expect(useCheckoutStore().placeOrder(order)).rejects.toThrow('réseau')
    expect(useCheckoutStore().order).toBeNull()
    expect(useCartStore().count).toBe(2)
  })

  it('efface les données d’un autre utilisateur', () => {
    const checkout = useCheckoutStore()
    checkout.start(1)
    checkout.details.name = 'Camille'
    checkout.start(1)
    expect(checkout.details.name).toBe('Camille')
    checkout.start(2)
    expect(checkout.details.name).toBe('')
  })
})
