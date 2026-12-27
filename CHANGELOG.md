# Changelog

Toutes les évolutions notables du projet sont listées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions selon
[Semantic Versioning](https://semver.org/lang/fr/).

## [1.0.2] - Semaine 3

### Documentation

- Journaux IA d'Alexandra et de Léo complétés (#50, #52). Aucun changement sur le site.

## [1.0.1] - Hotfix semaine 3

### Corrigé

- Valider le formulaire de connexion ou de coordonnées avant la fin du chargement ne place plus la
  saisie, dont le mot de passe, dans l'URL (#47).

## [1.0.0] - Semaine 3

### Ajouté

- **Avis clients** sur la fiche produit : note moyenne, tri, filtre par notes et histogramme accessible (#33).
- **Fusion du panier** de l'invité avec celui du compte à la connexion, résumée par un message (#34).
- **Commande** (`/commande`) en 5 étapes : panier, connexion, coordonnées, livraison et paiement fictif,
  confirmation. Utilisable entièrement au clavier (#35).
- Tests Playwright du parcours de commande, exécutés en CI (#36).
- Rapports Lighthouse et compte rendu d'accessibilité (#37).

### Corrigé

- Les adresses e-mail des auteurs d'avis n'apparaissent plus dans le HTML des fiches produit (#33).
- Sur mobile, le bouton « + » du panier ne passe plus sous le prix (#35).
- Le focus clavier n'est plus perdu après le retrait d'un article du panier (#35).
- Contour de focus et bord des champs plus contrastés (#37).

## [0.2.0] - Semaine 2

### Ajouté

- **Comparateur** (`/comparer?ids=…`) : jusqu'à 3 produits côte à côte, sélection persistée en
  cookie, lien partageable, meilleures valeurs signalées par un texte, option « Afficher uniquement
  les différences ». Tableau accessible, utilisable au clavier et sur mobile (#20).
- **Produits vus récemment** : les 10 dernières fiches consultées, sur l'accueil et en bas de la
  fiche produit, présentes dès le rendu serveur. Bouton « Effacer l'historique » (#21).

### Corrigé

- Fins de ligne LF imposées par `.gitattributes` : `npm run format:check` passe aussi sous
  Windows (#24).

## [0.1.1] - Hotfix semaine 2

### Corrigé

- « ← Retour au catalogue » depuis une fiche produit restaure les filtres, la recherche, le tri et
  la page d'origine au lieu de revenir au catalogue vierge (#18). La carte produit transmet l'état
  du catalogue dans l'URL de la fiche, qui le valide avant de l'utiliser.

## [0.1.0] - Semaine 1

### Ajouté

- **Catalogue** (`/produits`) : liste paginée par 12, recherche avec debounce de 300 ms, filtres
  par catégorie et par prix, tri par prix, note ou titre. L'URL est la source de vérité (rendu
  serveur, bouton retour, liens partageables). États de chargement, de liste vide et d'erreur.
- **Fiche produit** (`/produits/[id]`) : galerie, description, marque, note, stock, garantie,
  livraison, avis. SEO avec `useSeoMeta` et Open Graph. Vraie erreur 404 pour un produit inexistant.
- **Panier** (`/panier`) : store Pinia persisté en cookie, ajout, suppression et modification de
  quantité dans la limite du stock, code promo, récapitulatif détaillé des remises.
- **Moteur de promotions** (`utils/promotions.ts`) : remise beauté, code `TROYES10`, plafond de
  25 %, livraison offerte dès 80 € hors meubles. 8 scénarios d'acceptation testés, couverture 100 %.
- **Authentification DummyJSON** : connexion, utilisateur chargé côté serveur, page `/compte`
  protégée par middleware, rafraîchissement du token en single-flight, déconnexion.
- Outillage : ESLint, Prettier, typecheck strict, Vitest avec seuil de couverture, CI GitHub
  Actions, déploiement Netlify, template de PR.
