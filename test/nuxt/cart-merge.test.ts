import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useCartStore } from '~/stores/cart'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn<(url: string) => Promise<unknown>>() }))
mockNuxtImport('$fetch', () => fetchMock)

describe('fusion du panier à la connexion', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    useCartStore().clear()
  })

  it('ajoute les articles du compte, dans la limite du stock', async () => {
    fetchMock.mockImplementation(async (url) =>
      url.includes('/carts/user/')
        ? { carts: [{ products: [{ id: 1, quantity: 30 }] }] }
        : { id: 1, stock: 4 },
    )
    const cart = useCartStore()
    cart.add(1, 10, 2)
    await cart.mergeAccountCart(1)
    expect(cart.items).toEqual([{ productId: 1, quantity: 4 }])
    expect(cart.mergeMessage).toContain('2 articles de votre compte')
    expect(cart.mergeMessage).toContain('limitées au stock')
  })

  it('conserve le panier de l’invité si l’API ne répond pas', async () => {
    fetchMock.mockRejectedValue(new Error('réseau'))
    const cart = useCartStore()
    cart.add(1, 10, 2)
    await cart.mergeAccountCart(1)
    expect(cart.items).toEqual([{ productId: 1, quantity: 2 }])
    expect(cart.mergeMessage).toContain('conservés')
  })
})
