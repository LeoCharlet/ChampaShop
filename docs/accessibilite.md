# Accessibilité : compte rendu

Vérifications du 27/12/2026, sur le build de production lancé en local.

## Lighthouse

Lighthouse 13.9.1, configuration mobile, catégorie accessibilité.

| Page                      | Mode       | Score | Rapport                                               |
| ------------------------- | ---------- | ----- | ----------------------------------------------------- |
| Accueil                   | Navigation | 100   | [rapport](lighthouse/01-accueil.html)                 |
| Catalogue                 | Navigation | 100   | [rapport](lighthouse/02-catalogue.html)               |
| Fiche produit             | Navigation | 100   | [rapport](lighthouse/03-fiche-produit.html)           |
| Comparateur (2 produits)  | Navigation | 100   | [rapport](lighthouse/04-comparateur.html)             |
| Commande 1 : panier       | Navigation | 100   | [rapport](lighthouse/05-commande-1-panier.html)       |
| Commande 2 : connexion    | Navigation | 100   | [rapport](lighthouse/06-commande-2-connexion.html)    |
| Commande 3 : coordonnées  | Navigation | 100   | [rapport](lighthouse/07-commande-3-coordonnees.html)  |
| Commande 4 : livraison    | Instantané | 100   | [rapport](lighthouse/08-commande-4-livraison.html)    |
| Commande 5 : confirmation | Instantané | 100   | [rapport](lighthouse/09-commande-5-confirmation.html) |

- **Pourquoi « instantané » pour les étapes 4 et 5 ?** Le mode navigation recharge la page. Or les coordonnées restent en mémoire, car ce sont des données personnelles : un rechargement ramène donc à une étape précédente. Le mode instantané analyse la page telle qu'elle est affichée.
- Le profil connecté et l'envoi de la commande étaient simulés.
- Un score de 100 ne prouve pas que le site est accessible, d'où les vérifications suivantes.

## Clavier

Contrôles automatisés dans un vrai navigateur (touches envoyées par un script) :

- **Contour de focus** : parcours avec Tab de l'accueil, du catalogue, de la fiche produit, du comparateur, du panier et des étapes 1 et 3 de la commande. Chaque élément atteint a un contour visible, et « Aller au contenu » est toujours le premier.
- **Commande** : de l'étape 1 à la confirmation, tout se fait avec Tab, Entrée et les flèches. Le focus arrive sur le titre de chaque étape.
- **Erreurs** : après un envoi invalide, le récapitulatif reçoit le focus et ses liens mènent aux champs.
- **Avis** : les barres de l'histogramme se filtrent avec Entrée ou Espace, sans perte de focus.

## Lecteur d'écran

**Le test manuel avec NVDA ou VoiceOver demandé par le sujet n'a pas été réalisé.** On ne sait donc
pas comment la commande est réellement restituée à l'oreille.

À la place, un script a relevé pendant une commande ce que le navigateur (Edge) transmet aux lecteurs
d'écran :

- chaque champ a un nom, est indiqué comme obligatoire, et son message d'erreur lui est rattaché ;
- l'ajout au panier, la fusion du panier et le titre de chaque étape passent par une zone annoncée ;
- après un envoi invalide, le focus est sur « 1 erreur à corriger ».

Ce contrôle vérifie les informations fournies, pas leur lecture : il ne remplace pas un vrai test.

## Problèmes trouvés et corrigés

| Problème                                                                                | Correction                                                |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Contour de focus trop clair sur les bandeaux beiges (2,97:1)                            | Couleur dédiée `--color-focus` : 4,85:1 au minimum        |
| Bord des champs du panier, du code promo et des filtres peu visible (2,14:1)            | Bord plus foncé : 3,84:1                                  |
| Focus perdu après le retrait d'un article du panier                                     | Le focus va au titre de la page et le retrait est annoncé |
| Sur mobile, le bouton « + » du panier passait sous le prix                              | Les boutons de quantité occupent leur propre ligne        |
| Étape refusée : la page aurait changé seule pendant la saisie des coordonnées           | L'URL est toujours remise en accord avec l'étape affichée |
| Validation très rapide du paiement : erreur affichée à tort                             | L'envoi attend le chargement des prix                     |
| Focus perdu après un retrait du comparateur ou l'effacement de l'historique (semaine 2) | Le focus est replacé et l'action est annoncée             |
| Modes de paiement signalés comme invalides dès l'arrivée sur l'étape                    | L'état invalide n'apparaît qu'après un envoi sans choix   |
