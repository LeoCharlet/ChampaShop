import type { CartLine } from './cart'

/** Étapes de la commande. « connexion » se passe sur la page /connexion. */
export type CheckoutStep = 'panier' | 'connexion' | 'coordonnees' | 'livraison' | 'confirmation'

/** Coordonnées de livraison : clés identiques aux champs du formulaire */
export interface ShippingDetails {
  name: string
  address: string
  postalCode: string
  city: string
  phone: string
}

/** Paiement fictif : on ne demande que le mode, jamais de numéro */
export type PaymentMethod = 'carte' | 'virement'

/** Une erreur de formulaire et le champ vers lequel renvoyer */
export interface FieldError {
  fieldId: string
  message: string
}

/** Ce qu'on garde de la commande pour la page de confirmation */
export interface PlacedOrder {
  id: number
  totalCents: number
  payment: PaymentMethod
  details: ShippingDetails
}

/** Ce qu'il faut pour envoyer une commande */
export interface OrderRequest {
  lines: CartLine[]
  totalCents: number
  payment: PaymentMethod
}
