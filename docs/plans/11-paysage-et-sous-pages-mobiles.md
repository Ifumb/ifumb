# Téléphone en paysage, ouverture du graphe et sous-pages

Lot 5, dernier de l'audit mobile du 9 décembre 2026. Mesures de départ :

- à 780 × 360 px, un téléphone tenu en paysage recevait la mise en page d'ordinateur, avec des boutons de 26 à 32 px et des champs en 14 px ;
- sur cet écran, la page de l'arbre défilait de 81 px, et la bulle de visite « Vos arbres » recouvrait la liste qu'elle présente ;
- à 360 px, un arbre plus large que l'écran s'ouvrait centré, ancêtres coupés, sous une colonne de contrôles haute de 236 px ;
- le fil d'Ariane de la fiche membre réduisait le nom du membre à « Alpha I », et l'onglet « Dates & Lieux » passait sur deux lignes ;
- 14 sous-pages commençaient par un lien « Retour à … ».

Aucun changement de droits. Seul ajout côté cœur : la lecture d'une union dit désormais si l'arbre fait partie des arbres du lecteur (`inViewerTrees`), comme la fiche membre, pour placer la page sous « Mes arbres » ou « Explorer ».

## Architecture et validation par fichier

Le changement est presque entièrement côté présentation. Il ne touche ni contrat d'API, ni schéma, ni secret, ni route. Points 9 à 14 du skill : sans objet, sauf le champ en lecture ajouté à `GetUnionUseCase`.

| Fichier                                                                                                         | Responsabilité, checklist et test                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `globals.css`                                                                                                   | Variantes `phone` (moins de 768 px de large ou moins de 500 px de haut), `wide` (son complément) et `short` (moins de 500 px de haut). Jetons `site-header` (3,5 rem + 1 px de bordure) et `above-graph-controls`.                                                               |
| `shell.css`, `workspace.css`, `tours.css`, `brand-logo.tsx`, `member-profile-view.tsx`, `header-navigation.tsx` | Les règles des lots 1 à 4 passent de `max-md:`/`md:` à `phone:`/`wide:`. Le téléphone en paysage reçoit ainsi le menu, l'en-tête sur une ligne, les cibles de 44 px et les champs en 16 px.                                                                                      |
| `workspace.css`                                                                                                 | L'espace de l'arbre mesure la vraie hauteur de l'en-tête : le défilement de 1 px qui existait aussi en portrait disparaît. Plus de hauteur minimale sur écran bas. Sur téléphone, les contrôles du graphe passent sur une ligne ; « ? », la minimap et « Outils » sont replacés. |
| `tours.css`                                                                                                     | Bulles plus larges et plus serrées sur écran bas.                                                                                                                                                                                                                                |
| `opening-frame.ts`, `graph-dimensions.ts` (`nodeSize`, partagé avec la mise en page)                            | Fonction pure : quelles générations, à partir du haut, tiennent à l'écran au zoom de lecture. Elle réutilise `getViewportForBounds` de React Flow.                                                                                                                               |
| `use-opening-fit.ts`, `phone-media-query.ts`, `family-graph.tsx`                                                | Le choix des nœuds se fait au montage du canevas, sur téléphone seulement. L'ordinateur garde le cadrage d'ensemble.                                                                                                                                                             |
| `form-tabs.tsx`                                                                                                 | Sur téléphone, onglets sur une ligne, en 44 px, avec un défilement horizontal en dernier recours.                                                                                                                                                                                |
| `breadcrumbs.ts`, `collaborator-breadcrumbs.tsx`, `shell.css`                                                   | `collaboratorTrail` et `treeLinkOf`. Sur téléphone, les étapes intermédiaires se raccourcissent avant la page courante.                                                                                                                                                          |
| 13 pages et vues réservées aux collaborateurs, et la page d'une union                                           | Le fil d'Ariane remplace « Retour à … ». Il est masqué dans les fenêtres superposées, où « Fermer » joue ce rôle.                                                                                                                                                                |
| `get-union.ts`, `union-page-view-models.ts`                                                                     | `inViewerTrees`, puis `trail` à la place de `tree`. Tests unitaires mis à jour.                                                                                                                                                                                                  |
| `audit-log-view.tsx`, `tests/e2e/support/journal.ts`                                                            | La liste du journal est nommée (« Entrées du journal »), pour que les tests ne comptent plus celle du fil d'Ariane.                                                                                                                                                              |
| `opening-frame.test.ts`                                                                                         | Arbre qui tient, arbre trop large, longue lignée, unions conservées, graphe vide.                                                                                                                                                                                                |
| `mobile-landscape.spec.ts`                                                                                      | Écrit avant la correction (rouge). En paysage, il vérifie : pas de défilement, menu, en-tête sur une ligne, cibles de 44 px, champs en 16 px, « Outils » sans chevauchement, axe, bulle « Vos arbres » à côté de sa cible.                                                       |
| `mobile-tree-workspace.spec.ts`                                                                                 | À 360 et 412 px, les fondateurs sont entièrement visibles à l'ouverture, et les contrôles tiennent sur une ligne sans recouvrir « ? » ni la minimap.                                                                                                                             |
| `mobile-subpages.spec.ts`                                                                                       | Sur la fiche, le nom du membre et les onglets restent lisibles. Les 14 sous-pages ont le bon fil d'Ariane et plus aucun « Retour à ».                                                                                                                                            |
| `mobile-touch-targets.spec.ts`                                                                                  | Exemption « Retour à » retirée.                                                                                                                                                                                                                                                  |
| Captures                                                                                                        | Les captures mobiles sont régénérées et revues. Sur ordinateur, les écarts viennent uniquement du pixel de défilement corrigé.                                                                                                                                                   |

## Limites connues

En paysage, la zone du graphe reste basse (environ 250 px). À l'ouverture, les outils flottants peuvent recouvrir le haut des cartes des fondateurs.

Commits proposés :

- `fix(ui): treat landscape phones as phones and fit the first graph view` ;
- `fix(ui): replace back links with breadcrumbs and fit the member profile on phones`.

Version corrective.
