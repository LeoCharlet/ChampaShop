# Usage de l'IA — Alexandra

Mes raisons n'ont pas été notées au moment des choix. La dernière colonne indique donc ce qui a été gardé et
comment cela a été vérifié. Ces vérifications ont été faites par Claude Code.

## Semaine 1 (F2 Fiche produit, F5 Authentification, docs de release)

Peu d'usage de l'IA, non consigné à l'époque : aucune entrée détaillée n'est donc listée.

## Semaine 2

| Date  | Outil       | Ce que j'ai demandé                                                                    | Ce que j'ai gardé / modifié / rejeté, et pourquoi                                                                                                                 |
| ----- | ----------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10/12 | Claude Code | Reprise du projet : état du dépôt et du code, plan d'action                            | Plan suivi. Le contrôle a révélé que `format:check` échouait sous Windows, d'où #24                                                                               |
| 14/12 | Claude Code | Review de #19 (hotfix) : explication du code, tests, rédaction                         | Review postée telle quelle (approbation). Vérifié : 104 tests, essais dans le navigateur                                                                          |
| 14/12 | Claude Code | Review de #22 (F6) : explication du code, tests, rédaction                             | Review postée telle quelle (changements demandés). Vérifié : 125 tests et essai au clavier, qui a montré un focus perdu et un message annoncé faux. Léo a corrigé |
| 14/12 | Claude Code | Review de #23 (F7) : explication du code, tests, rédaction                             | Review postée telle quelle (changement demandé). Vérifié : 112 tests et essai au clavier, qui a montré un focus perdu. Léo a corrigé                              |
| 14/12 | Claude Code | Fins de ligne CRLF sous Windows : issue #24, `.gitattributes`, PR #25                  | Solution gardée telle quelle. Vérifié sur un clone neuf : 61 fichiers signalés avant, 0 après                                                                     |
| 16/12 | Claude Code | Réécriture de ce journal, qui était une copie de celui de Léo                          | Semaine 1 laissée sans détail, faute de trace : rien n'a été reconstitué après coup                                                                               |
| 16/12 | Claude Code | Revérification de #22, #23 et #28, rédaction des approbations et merges dans `develop` | Gardé tel quel. Vérifié : corrections de Léo retestées au clavier, 149 tests sur les branches réunies                                                             |
| 16/12 | Claude Code | Docs de la release v0.2.0 : README et CHANGELOG                                        | Gardé, puis complété après la review de #30 (renvois aux issues dans le CHANGELOG)                                                                                |

## Semaine 3 (F8 Avis, F9 Commande, accessibilité, Playwright)

Faute de temps, j'ai demandé à Claude Code de réaliser toute la semaine 3 depuis mon compte. Le code, les
tests, les descriptions de PR et la documentation ont été écrits par Claude. Léo a approuvé les PR.

| Date  | Outil       | Ce que j'ai demandé                                                         | Ce que j'ai gardé / modifié / rejeté, et pourquoi                                                                                                                          |
| ----- | ----------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 27/12 | Claude Code | F8 Avis (#33) : fonctions, histogramme, tests                               | Gardé tel quel, faute de temps. Vérifié : tests, essai au clavier, aucun e-mail dans le HTML                                                                               |
| 27/12 | Claude Code | Fusion du panier (#34) : `mergeCarts`, message, tests                       | Gardé tel quel, faute de temps. Vérifié : tests, essai avec un vrai panier DummyJSON                                                                                       |
| 27/12 | Claude Code | Commande (#35) : 5 étapes, validation, focus, tests                         | Gardé tel quel, faute de temps. Vérifié : tests et commande complète jouée par un script (coordonnées et paiement au clavier), qui a révélé deux bugs corrigés avant la PR |
| 27/12 | Claude Code | Tests Playwright et CI (#36)                                                | Gardé tel quel, faute de temps. Vérifié : 3 parcours réussis en local et en CI                                                                                             |
| 27/12 | Claude Code | Accessibilité (#37) : Lighthouse, corrections, compte rendu                 | Gardé tel quel, faute de temps. Test NVDA proposé par Claude mais non fait, et indiqué comme tel                                                                           |
| 27/12 | Claude Code | Docs de la release v1.0.0 (#38)                                             | Gardé tel quel, faute de temps                                                                                                                                             |
| 27/12 | Claude Code | Hotfix v1.0.1 (#47) : mot de passe visible dans l'URL si on valide trop tôt | Problème trouvé par Claude en testant le site en ligne. Correction gardée telle quelle. Vérifié : le nouveau test échouait en ligne avant, il passe après                  |
