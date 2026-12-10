# Zones tactiles de 44 px sur téléphone

Lot 3 de l’audit mobile du 9 décembre 2026. Sur téléphone, beaucoup de boutons et de liens isolés
faisaient 19 à 36 px de haut : icônes de l’en-tête, fil d’Ariane, en-tête de l’arbre, contrôles
du graphe, pied de page, listes de liens. Apple et Google recommandent 44 à 48 px pour le doigt.
Aucun changement métier.

## Architecture et validation par fichier

Présentation uniquement. Aucun contrat API, schéma, secret, route ou parcours d’autorisation
modifié. Points 9 à 14 du skill : seule l’UI est concernée ; le reste est sans objet.

| Fichier                                                                                       | Responsabilité, checklist et test                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/presentation/styles/shell.css`                                                           | Sous 768 px : icônes et actions de l’en-tête, menu mobile, bouton principal, onglets d’Explorer, fil d’Ariane (icône retour centrée), pied de page à 44 px ; nouvelle classe `link-list` pour les liens isolés                                                                           |
| `src/presentation/styles/workspace.css`                                                       | Sous 768 px : actions de l’en-tête de l’arbre, colonne des membres (48 px, bordure comprise), boutons Membre et Union, recherche, boutons des panneaux d’outils, contrôles de React Flow (hors layer), minimap                                                                           |
| `src/presentation/styles/tours.css`                                                           | Bouton « ? » du graphe décalé pour ne plus chevaucher les contrôles agrandis                                                                                                                                                                                                             |
| `src/presentation/components/ui/brand-logo.tsx`                                               | Logo à 44 px de haut sur téléphone                                                                                                                                                                                                                                                       |
| `link-list.tsx`, `union-page-view.tsx`, `union-relations-view.tsx`, `member-profile-view.tsx` | Classe `link-list` sur les listes de liens isolés ; liens d’action de la fiche à 44 px                                                                                                                                                                                                   |
| `floating-panel-position.ts` et les cinq panneaux d’outils                                    | Défaut révélé par les boutons agrandis : un panneau ouvert près du bas d’un écran court sortait de l’écran (hauteur minimale imposée). Il s’ouvre maintenant vers le haut quand il y a plus de place, comme le sélecteur de membres, et sa hauteur ne dépasse jamais la place disponible |
| `tests/unit/presentation/floating-panel-position.test.ts`                                     | Écrit avant la correction : ouverture vers le bas, vers le haut, et vers le bas quand le haut est plus petit                                                                                                                                                                             |
| `tests/e2e/mobile-touch-targets.spec.ts`                                                      | Écrit avant la correction (rouge) : à 390 px, chaque bouton et lien isolé fait au moins 44 px sur 9 écrans, le menu mobile ouvert et le panneau Outils ouvert ; pas de défilement horizontal à 360 px ; axe ; sur ordinateur, le bouton d’aide garde 32 px                               |
| Captures `tree-empty-mobile`, `tour-mobile`, `tour-phone-360/412-connections`                 | Régénérées et revues à l’œil. Aucune capture sur ordinateur modifiée                                                                                                                                                                                                                     |

Exceptions du test, chacune justifiée dans le fichier : liens au milieu d’une phrase (exception
WCAG 2.5.8), cases à cocher dont le libellé est cliquable, lien d’évitement, crédit de React
Flow, cartes du graphe (leur taille suit le zoom choisi par la personne), liens « Retour à … »
(remplacés par le fil d’Ariane au lot 5).

## Hors périmètre

Sur téléphone, l’en-tête de l’arbre occupe désormais deux lignes de 44 px, et le graphe perd
d’autant en hauteur : c’est l’objet du lot 4 (en-tête de l’arbre et colonne des membres).

Commit proposé : `fix(ui): give phone touch targets 44px` — patch.
