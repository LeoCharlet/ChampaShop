// Types des réponses de l'API DummyJSON (https://dummyjson.com/docs)
// Écrits à partir des réponses réelles de l'API.

/** Avis tel que l'application le manipule : sans l'adresse e-mail (RGPD) */
export interface Review {
  rating: number
  comment: string
  date: string
  reviewerName: string
}

/** Avis tel que l'API le renvoie */
export interface ApiReview extends Review {
  reviewerEmail: string
}

export interface ProductDimensions {
  width: number
  height: number
  depth: number
}

export interface ProductMeta {
  createdAt: string
  updatedAt: string
  barcode: string
  qrCode: string
}

export interface Product {
  id: number
  title: string
  description: string
  category: string
  price: number
  discountPercentage: number
  rating: number
  stock: number
  tags: string[]
  /** Absent sur certains produits (ex. catégorie groceries) */
  brand?: string
  sku: string
  weight: number
  dimensions: ProductDimensions
  warrantyInformation: string
  shippingInformation: string
  availabilityStatus: string
  reviews: Review[]
  returnPolicy: string
  minimumOrderQuantity: number
  meta: ProductMeta
  images: string[]
  thumbnail: string
}

/** Réponse brute de GET /products/:id, avant de retirer les adresses e-mail */
export interface ApiProduct extends Omit<Product, 'reviews'> {
  reviews: ApiReview[]
}

/** Version allégée d'un produit, suffisante pour une carte du catalogue */
export type ProductSummary = Pick<
  Product,
  'id' | 'title' | 'price' | 'discountPercentage' | 'rating' | 'thumbnail' | 'category'
>

/** Réponse paginée des routes /products, /products/search et /products/category/:slug */
export interface ProductsResponse<T = Product> {
  products: T[]
  total: number
  skip: number
  limit: number
}

/** Élément de GET /products/categories */
export interface Category {
  slug: string
  name: string
  url: string
}

export interface User {
  id: number
  username: string
  email: string
  firstName: string
  lastName: string
  gender: string
  image: string
}

/** Champs de GET /auth/me utilisés pour pré-remplir la commande */
export interface UserProfile extends User {
  phone?: string
  address?: { address: string; city: string; postalCode: string }
}

/** Réponse de POST /carts/add, limitée au champ utilisé */
export interface AddCartResponse {
  id: number
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

/** Réponse de POST /auth/login */
export type LoginResponse = User & AuthTokens

/** Réponse de GET /carts/user/:id, limitée aux champs utilisés (ni stock ni catégorie) */
export interface UserCartsResponse {
  carts: { products: { id: number; quantity: number }[] }[]
}
