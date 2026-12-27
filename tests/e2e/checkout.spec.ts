import { expect, test } from '@playwright/test'
import type { Page, Route } from '@playwright/test'

/*
 * Parcours « invité → connexion → fusion du panier → commande ».
 * Le catalogue vient de l'API réelle. La connexion, le panier du compte et l'envoi de la
 * commande sont simulés avec page.route() : le résultat ne dépend pas des données du
 * compte de démonstration, et aucun identifiant n'est envoyé.
 */
const API = 'https://dummyjson.com'
const PRODUCT_A = { id: 1, title: 'Essence Mascara Lash Princess' }
const PRODUCT_B = { id: 2, title: 'Eyeshadow Palette with Mirror' }
const PRODUCT_C = { id: 3, title: 'Powder Canister' }

const USER = {
  id: 1,
  username: 'emilys',
  email: 'emily@example.com',
  firstName: 'Emily',
  lastName: 'Johnson',
  gender: 'female',
  image: '/favicon.ico',
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
}

async function mockApi(page: Page, path: string, status: number, json: unknown): Promise<void> {
  await page.route(`${API}${path}`, (route: Route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: CORS })
      : route.fulfill({ status, json, headers: CORS }),
  )
}

/** Attend la fin de l'hydratation : avant, un clic serait perdu */
async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const { useNuxtApp } = window as { useNuxtApp?: () => { isHydrating?: boolean } }
    return useNuxtApp?.().isHydrating === false
  })
}

async function addFromCatalog(page: Page, title: string, times: number): Promise<void> {
  await page.getByRole('link', { name: 'Catalogue', exact: true }).click()
  await page.getByRole('link', { name: title }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  for (let i = 0; i < times; i++) {
    await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  }
}

/** Le titre de l'étape a le focus et le titre de la page suit */
async function expectStep(page: Page, number: number, label: string): Promise<void> {
  await expect(page.getByRole('heading', { level: 1, name: label })).toBeFocused()
  await expect(page).toHaveTitle(`Étape ${number} sur 5 – ${label} · ChampaShop`)
  await expect(
    page.getByRole('navigation', { name: 'Étapes de la commande' }).locator('[aria-current=step]'),
  ).toContainText(label)
}

/** Tab jusqu'à l'élément voulu : échoue s'il est inaccessible au clavier */
async function tabTo(page: Page, role: 'textbox' | 'button' | 'link' | 'radio', name: string) {
  const target = page.getByRole(role, { name })
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  throw new Error(`« ${name} » n'est pas accessible avec Tab`)
}

async function fillByKeyboard(page: Page, label: string, value: string): Promise<void> {
  await tabTo(page, 'textbox', label)
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(value)
}

test('un invité se connecte, retrouve son panier fusionné et commande', async ({ page }) => {
  await mockApi(page, '/auth/login', 200, { ...USER, accessToken: 'test', refreshToken: 'test' })
  await mockApi(page, '/auth/me', 200, USER)
  await mockApi(page, '/carts/add', 201, { id: 209 })
  await mockApi(page, '/carts/user/1', 200, {
    carts: [
      {
        products: [
          { id: PRODUCT_A.id, quantity: 3 },
          { id: PRODUCT_C.id, quantity: 1 },
        ],
      },
    ],
  })

  await page.goto('/')
  await waitForHydration(page)
  await addFromCatalog(page, PRODUCT_A.title, 2)
  await addFromCatalog(page, PRODUCT_B.title, 1)

  // Étape 2 : l'invité est redirigé vers la connexion
  await page.getByRole('link', { name: /^Panier/ }).click()
  await page.getByRole('link', { name: 'Passer la commande' }).click()
  await expect(page).toHaveURL('/connexion?redirect=/commande')
  await expectStep(page, 2, 'Connexion')
  await page.getByLabel('Identifiant').fill('emilys')
  await page.getByLabel('Mot de passe').fill('emilyspass')
  await page.keyboard.press('Enter')

  // Étape 1 : panier fusionné, A × 3 (le plus grand), B × 1, C × 1
  await expectStep(page, 1, 'Panier')
  await expect(page).toHaveURL('/commande')
  await expect(
    page.getByRole('status').filter({ hasText: '2 articles de votre compte ont été ajoutés' }),
  ).toBeVisible()
  await expect(page.getByLabel(`Quantité de ${PRODUCT_A.title}`)).toHaveValue('3')
  await expect(page.getByLabel(`Quantité de ${PRODUCT_B.title}`)).toHaveValue('1')
  await expect(page.getByLabel(`Quantité de ${PRODUCT_C.title}`)).toHaveValue('1')

  // Étape 3 : au clavier uniquement
  await tabTo(page, 'link', 'Continuer vers les coordonnées')
  await page.keyboard.press('Enter')
  await expectStep(page, 3, 'Coordonnées')
  await expect(page.getByLabel('Nom complet')).toHaveValue('Emily Johnson')

  await fillByKeyboard(page, 'Nom complet', 'Camille Durand')
  await fillByKeyboard(page, 'Adresse', '12 rue de la Paix')
  await fillByKeyboard(page, 'Code postal', '100')
  await fillByKeyboard(page, 'Ville', 'Troyes')
  await fillByKeyboard(page, 'Téléphone', '06 12 34 56 78')
  await page.keyboard.press('Enter')

  // Le récapitulatif prend le focus, son lien mène au champ en erreur
  await expect(page.getByRole('group', { name: '1 erreur à corriger' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  const postalCode = page.getByLabel('Code postal')
  await expect(postalCode).toBeFocused()
  await expect(postalCode).toHaveAttribute('aria-invalid', 'true')
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('10000')
  await page.keyboard.press('Enter')
  await expectStep(page, 4, 'Livraison et paiement')

  // Le bouton précédent du navigateur conserve la saisie
  await page.goBack()
  await expectStep(page, 3, 'Coordonnées')
  await expect(postalCode).toHaveValue('10000')
  // Avec une coordonnée invalide, le bouton suivant ne permet pas de sauter l'étape,
  // et corriger le champ ne fait pas avancer tout seul
  await page.getByLabel('Ville').fill('')
  await page.goForward()
  await expect(page).toHaveURL('/commande?etape=coordonnees')
  await page.getByLabel('Ville').fill('Troyes')
  await expect(page.getByLabel('Ville')).toBeFocused()
  await page.keyboard.press('Enter')
  await expectStep(page, 4, 'Livraison et paiement')

  // Étape 4 : paiement
  await tabTo(page, 'radio', 'Carte')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Virement' })).toBeChecked()
  await tabTo(page, 'button', 'Confirmer la commande')
  await page.keyboard.press('Enter')

  // Étape 5 : confirmation
  await expectStep(page, 5, 'Confirmation')
  await expect(page.getByText('Commande n° 209')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Panier (0 article)' })).toBeVisible()
})

test('des identifiants invalides sont annoncés', async ({ page }) => {
  await mockApi(page, '/auth/login', 400, { message: 'Invalid credentials' })
  await page.goto('/connexion?redirect=/commande')
  await waitForHydration(page)
  await page.getByLabel('Identifiant').fill('emilys')
  await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe')
  await page.getByRole('button', { name: 'Se connecter' }).click()

  await expect(page.getByRole('alert')).toHaveText('Identifiant ou mot de passe incorrect.')
  await expect(page).toHaveURL('/connexion?redirect=/commande')
})

test('un échec d’envoi est annoncé et ne vide pas le panier', async ({ page }) => {
  await mockApi(page, '/auth/login', 200, { ...USER, accessToken: 'test', refreshToken: 'test' })
  await mockApi(page, '/auth/me', 200, {
    ...USER,
    phone: '0612345678',
    address: { address: '12 rue de la Paix', city: 'Troyes', postalCode: '10000' },
  })
  await mockApi(page, '/carts/user/1', 200, { carts: [] })
  await mockApi(page, '/carts/add', 500, { message: 'Erreur' })

  await page.goto(`/produits/${PRODUCT_A.id}`)
  await waitForHydration(page)
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  await page.getByRole('link', { name: 'Voir le panier' }).click()
  await page.getByRole('link', { name: 'Passer la commande' }).click()
  await page.getByLabel('Identifiant').fill('emilys')
  await page.getByLabel('Mot de passe').fill('emilyspass')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.getByRole('link', { name: 'Continuer vers les coordonnées' }).click()
  await page.getByRole('button', { name: 'Continuer vers la livraison' }).click()

  // Sans mode de paiement : erreur de formulaire
  await page.getByRole('button', { name: 'Confirmer la commande' }).click()
  await expect(page.getByRole('group', { name: '1 erreur à corriger' })).toBeFocused()

  await page.getByRole('radio', { name: 'Carte' }).check()
  await page.getByRole('button', { name: 'Confirmer la commande' }).click()
  await expect(page.getByText('La commande n’a pas pu être envoyée.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Panier (1 article)' })).toBeVisible()
})

test('valider avant la fin du chargement ne met pas le mot de passe dans l’URL', async ({
  page,
}) => {
  // Sans script, la page reste dans l'état d'une connexion lente
  await page.route('**/*.js', (route) => route.abort())
  await page.goto('/connexion?redirect=/commande')
  await page.getByLabel('Identifiant').fill('valeur-fictive')
  await page.getByLabel('Mot de passe').fill('valeur-fictive')
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeDisabled()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/connexion?redirect=/commande')

  // Même si un envoi natif partait, rien ne serait écrit dans l'URL
  await page.locator('form').evaluate((form: HTMLFormElement) => form.submit())
  await page.waitForLoadState()
  expect(page.url()).not.toContain('valeur-fictive')
})
