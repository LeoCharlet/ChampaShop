import { describe, expect, it } from 'vitest'
import type { ShippingDetails } from '../../app/types/checkout'
import type { UserProfile } from '../../app/types/dummyjson'
import {
  emptyShipping,
  isCheckoutRedirect,
  prefillShipping,
  resolveCheckoutStep,
  stepTitle,
  validateShipping,
} from '../../app/utils/checkout'

const valid: ShippingDetails = {
  name: 'Camille Durand',
  address: '12 rue de la Paix',
  postalCode: '10000',
  city: 'Troyes',
  phone: '06 12 34 56 78',
}
const profile: UserProfile = {
  id: 1,
  username: 'test',
  email: 'test@example.com',
  firstName: 'Emily',
  lastName: 'Johnson',
  gender: 'female',
  image: '',
  phone: '+81 965-431-3024',
  address: { address: '626 Main Street', city: 'Phoenix', postalCode: '29112' },
}

describe('validateShipping', () => {
  it('accepte des coordonnées valides et retire les espaces autour', () => {
    expect(validateShipping({ ...valid, city: '  Troyes ' })).toEqual({
      success: true,
      details: valid,
    })
  })

  it('donne un seul message en français par champ vide', () => {
    const result = validateShipping(emptyShipping())
    expect(result.success).toBe(false)
    if (result.success) return
    expect(Object.keys(result.errors)).toEqual(['name', 'address', 'postalCode', 'city', 'phone'])
    expect(result.errors.city).toBe('Saisissez votre ville.')
  })

  it.each(['1000', '100000', '1000A', ''])('refuse le code postal « %s »', (postalCode) => {
    const result = validateShipping({ ...valid, postalCode })
    expect(result.success ? {} : result.errors).toEqual({
      postalCode: 'Le code postal doit contenir 5 chiffres, par exemple « 10000 ».',
    })
  })

  it.each(['0612345678', '+33 6 12 34 56 78', '+81 965-431-3024'])(
    'accepte le téléphone « %s »',
    (phone) => expect(validateShipping({ ...valid, phone }).success).toBe(true),
  )

  it.each(['12345', 'abcdefghij', '06 12 34 56 78 poste 2', '1234567890123456'])(
    'refuse le téléphone « %s »',
    (phone) => expect(validateShipping({ ...valid, phone }).success).toBe(false),
  )
})

describe('prefillShipping', () => {
  it('remplit les champs vides avec un profil qui passe la validation', () => {
    const details = prefillShipping(emptyShipping(), profile)
    expect(details.name).toBe('Emily Johnson')
    expect(validateShipping(details).success).toBe(true)
  })

  it('ne remplace pas une saisie', () => {
    expect(prefillShipping({ ...emptyShipping(), city: 'Reims' }, profile).city).toBe('Reims')
  })

  it('accepte un profil sans adresse ni téléphone', () => {
    const details = prefillShipping(emptyShipping(), {
      ...profile,
      phone: undefined,
      address: undefined,
    })
    expect(details).toEqual({ ...emptyShipping(), name: 'Emily Johnson' })
  })
})

describe('resolveCheckoutStep', () => {
  const ready = { hasItems: true, hasDetails: true, hasOrder: false }

  it('suit l’URL quand l’étape est accessible', () => {
    expect(resolveCheckoutStep(undefined, ready)).toBe('panier')
    expect(resolveCheckoutStep('coordonnees', ready)).toBe('coordonnees')
    expect(resolveCheckoutStep('livraison', ready)).toBe('livraison')
  })

  it('ne laisse pas sauter une étape', () => {
    expect(resolveCheckoutStep('livraison', { ...ready, hasDetails: false })).toBe('coordonnees')
    expect(resolveCheckoutStep('confirmation', ready)).toBe('panier')
    expect(resolveCheckoutStep('coordonnees', { ...ready, hasItems: false })).toBe('panier')
    expect(resolveCheckoutStep('abc', ready)).toBe('panier')
  })

  it('reste sur la confirmation après la commande, jusqu’au prochain panier', () => {
    const ordered = { hasItems: false, hasDetails: true, hasOrder: true }
    expect(resolveCheckoutStep('livraison', ordered)).toBe('confirmation')
    expect(resolveCheckoutStep('confirmation', { ...ordered, hasItems: true })).toBe('panier')
  })
})

describe('titres et redirection', () => {
  it('écrit le titre demandé', () => {
    expect(stepTitle('coordonnees')).toBe('Étape 3 sur 5 – Coordonnées')
  })

  it('reconnaît une connexion demandée par la commande', () => {
    expect(isCheckoutRedirect('/commande')).toBe(true)
    expect(isCheckoutRedirect('/commande?etape=livraison')).toBe(true)
    expect(isCheckoutRedirect('/commandes')).toBe(false)
    expect(isCheckoutRedirect('/compte')).toBe(false)
  })
})
