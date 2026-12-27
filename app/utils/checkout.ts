import { z } from 'zod'
import type { CheckoutStep, PaymentMethod, ShippingDetails } from '../types/checkout'
import type { UserProfile } from '../types/dummyjson'

export const CHECKOUT_STEPS: readonly { id: CheckoutStep; label: string }[] = [
  { id: 'panier', label: 'Panier' },
  { id: 'connexion', label: 'Connexion' },
  { id: 'coordonnees', label: 'Coordonnées' },
  { id: 'livraison', label: 'Livraison et paiement' },
  { id: 'confirmation', label: 'Confirmation' },
]

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  carte: 'Carte',
  virement: 'Virement',
}

/** Numéro de l'étape, à partir de 1 */
export function stepNumber(step: CheckoutStep): number {
  return CHECKOUT_STEPS.findIndex(({ id }) => id === step) + 1
}

/** Titre de la page : "Étape 3 sur 5 – Coordonnées" */
export function stepTitle(step: CheckoutStep): string {
  const number = stepNumber(step)
  return `Étape ${number} sur ${CHECKOUT_STEPS.length} – ${CHECKOUT_STEPS[number - 1]?.label}`
}

interface CheckoutProgress {
  hasItems: boolean
  hasDetails: boolean
  hasOrder: boolean
}

/**
 * Étape à afficher pour ?etape=…, sans jamais sauter une étape obligatoire :
 * l'URL est modifiable par l'utilisateur, et le bouton précédent peut ramener à une
 * étape qui n'a plus de sens (panier vidé après la commande).
 */
export function resolveCheckoutStep(raw: unknown, progress: CheckoutProgress): CheckoutStep {
  if (!progress.hasItems) return progress.hasOrder ? 'confirmation' : 'panier'
  if (raw === 'coordonnees') return 'coordonnees'
  if (raw === 'livraison') return progress.hasDetails ? 'livraison' : 'coordonnees'
  return 'panier'
}

/** Vrai si la page de connexion a été ouverte depuis la commande (étape 2) */
export function isCheckoutRedirect(redirect: string): boolean {
  return redirect === '/commande' || redirect.startsWith('/commande?')
}

// ---------- Coordonnées ----------

const PHONE_PATTERN = /^\+?[\d\s().-]+$/

/** Règles et messages au même endroit ; les espaces autour des valeurs sont retirés */
const shippingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Saisissez votre nom complet.')
    .max(100, 'Le nom est trop long (100 caractères maximum).'),
  address: z
    .string()
    .trim()
    .min(5, 'Saisissez votre adresse, par exemple « 12 rue de la Paix ».')
    .max(200, 'L’adresse est trop longue (200 caractères maximum).'),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Le code postal doit contenir 5 chiffres, par exemple « 10000 ».'),
  city: z
    .string()
    .trim()
    .min(1, 'Saisissez votre ville.')
    .max(100, 'Le nom de la ville est trop long (100 caractères maximum).'),
  // Numéros français et étrangers : 9 à 15 chiffres, séparateurs autorisés
  phone: z
    .string()
    .trim()
    .refine((value) => {
      const digits = value.replace(/\D/g, '').length
      return PHONE_PATTERN.test(value) && digits >= 9 && digits <= 15
    }, 'Saisissez un numéro de téléphone valide, par exemple « 06 12 34 56 78 ».'),
})

export type ShippingErrors = Partial<Record<keyof ShippingDetails, string>>

export type ShippingValidation =
  { success: true; details: ShippingDetails } | { success: false; errors: ShippingErrors }

/** Valide les coordonnées : valeurs nettoyées, ou un message par champ en erreur */
export function validateShipping(input: ShippingDetails): ShippingValidation {
  const result = shippingSchema.safeParse(input)
  if (result.success) return { success: true, details: result.data }

  const errors: ShippingErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ShippingDetails
    errors[field] ??= issue.message // on garde la première erreur de chaque champ
  }
  return { success: false, errors }
}

export function emptyShipping(): ShippingDetails {
  return { name: '', address: '', postalCode: '', city: '', phone: '' }
}

/** Complète les champs VIDES avec le profil : ne remplace jamais une saisie */
export function prefillShipping(details: ShippingDetails, profile: UserProfile): ShippingDetails {
  return {
    name: details.name || `${profile.firstName} ${profile.lastName}`.trim(),
    address: details.address || (profile.address?.address ?? ''),
    postalCode: details.postalCode || (profile.address?.postalCode ?? ''),
    city: details.city || (profile.address?.city ?? ''),
    phone: details.phone || (profile.phone ?? ''),
  }
}
