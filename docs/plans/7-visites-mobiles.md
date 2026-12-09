# Visites guidées sur téléphone

Lot 1 de l’audit mobile du 9 décembre 2026. Sur un téléphone, les outils du graphe (Filtres,
Chemin, Ancêtres, Connexions) sont repliés derrière le bouton « Outils ». La visite les visait
quand même : la bulle, sans cible visible, se collait en haut de l’écran et pointait dans le vide.
C’était le cas pour les trois étapes d’un arbre avec membres et pour la dernière étape d’un arbre
vide. Aucun changement métier.

## Architecture et validation par fichier

Présentation uniquement ; dépendances vers les couches internes inchangées. Aucun contrat API,
schéma, secret, route ou parcours d’autorisation modifié. Points 9 à 14 du skill : seule l’UI
est concernée ; route, action sensible, API externe et déploiement sont sans objet.

| Fichier                                                  | Responsabilité, checklist et test                                                                                                                                                                                                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/presentation/tours/reveal-tour-target.ts`           | Ouvre le panneau replié qui contient la cible d’une étape, trouvé par le contrat de divulgation (`aria-controls`, `aria-expanded`) et non par la structure de la page ; le referme quand une étape n’en a plus besoin et à la fin ; ne touche jamais un panneau ouvert par la personne. Tests unitaires |
| `src/presentation/tours/tour-driver.ts`                  | Garde les étapes dont la cible est visible ou révélable, révèle la cible avant chaque étape (Suivant comme Retour), saute une cible restée invisible, restaure le panneau à la fermeture. Focus rendu et Échap conservés. E2E                                                                           |
| `src/presentation/styles/tours.css`                      | Sous 768 px : boutons de la bulle et croix à 44 px, titre dégagé de la croix. Captures et axe                                                                                                                                                                                                           |
| `tests/unit/presentation/reveal-tour-target.test.ts`     | Écrit avant le module : cible visible, panneau à ouvrir, étapes successives dans le même panneau, fermeture, panneau déjà ouvert, cible introuvable                                                                                                                                                     |
| `tests/e2e/guided-tours.spec.ts`                         | Arbre vide et arbre avec membres à 360 et 412 px : chaque étape a une cible visible, une bulle dans l’écran qui ne la recouvre pas, une flèche, des boutons d’au moins 44 px ; Retour referme le panneau ; Échap le referme et rend le focus ; axe                                                      |
| Captures `tour-phone-360/412-connections`, `tour-mobile` | Nouvelles références mobiles, et la capture mobile du tableau de bord mise à jour pour les boutons agrandis. Captures sur ordinateur inchangées                                                                                                                                                         |

Les étapes et leurs textes, la visite sur ordinateur et la visite inter-arbres sont inchangés.
Le panneau « Outils » se referme à la fin de la visite pour ne pas laisser le graphe couvert.

## Hors périmètre

La bulle « Vos arbres » recouvre encore sa cible sur un téléphone en paysage (360 px de haut) :
ni au-dessus ni en dessous il n’y a la place pour la bulle. C’est un choix de conception, prévu
au lot 5 de l’audit, avec les autres points (champs à 16 px, zones tactiles, en-tête de l’arbre).

## Résultat

Avant : 4 étapes sur 6 sans cible visible à 360 et 412 px. Après : 6 sur 6 visibles, vérifié par
les tests de bout en bout et par une capture de chaque étape aux deux tailles.

Commit proposé : `fix(ui): keep guided tours on visible targets on mobile` — patch.
