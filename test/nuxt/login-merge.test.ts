import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import LoginPage from '~/pages/connexion.vue'
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'

const { fetchMock, navigateMock } = vi.hoisted(() => ({
  fetchMock: vi.fn<(url: string) => Promise<unknown>>(),
  navigateMock: vi.fn(),
}))
mockNuxtImport('$fetch', () => fetchMock)
mockNuxtImport('navigateTo', () => navigateMock)

async function submitLogin(): Promise<void> {
  const page = await mountSuspended(LoginPage, { route: '/connexion?redirect=/panier' })
  await page.get('#username').setValue('utilisateur-test')
  await page.get('#password').setValue('mot-de-passe-test')
  await page.get('form').trigger('submit')
  await flushPromises()
}

describe('connexion et panier', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    navigateMock.mockReset()
    useAuthStore().logout()
    useCartStore().clear()
  })

  it('fusionne le panier avant la redirection', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (url.endsWith('/auth/login')) return { id: 7, accessToken: 'a', refreshToken: 'b' }
      if (url.endsWith('/carts/user/7')) return { carts: [{ products: [{ id: 3, quantity: 2 }] }] }
      return { stock: 5 }
    })
    await submitLogin()
    expect(useCartStore().items).toEqual([{ productId: 3, quantity: 2 }])
    expect(navigateMock).toHaveBeenCalledWith('/panier')
  })

  it('connecte quand même si le panier du compte est indisponible', async () => {
    fetchMock.mockImplementation(async (url) => {
      if (url.endsWith('/auth/login')) return { id: 7, accessToken: 'a', refreshToken: 'b' }
      throw new Error('réseau')
    })
    await submitLogin()
    expect(useAuthStore().isLoggedIn).toBe(true)
    expect(navigateMock).toHaveBeenCalledWith('/panier')
  })
})
