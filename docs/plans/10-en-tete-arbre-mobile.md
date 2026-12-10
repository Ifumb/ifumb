# En-tête de l’arbre et liste des membres sur téléphone

Lot 4 de l’audit mobile du 9 décembre 2026. À 360 × 780 px, l’en-tête de l’arbre occupait deux
lignes (113 px) et la colonne des membres 48 px de large en permanence pour un seul bouton : le
graphe ne gardait que 312 × 611 px. Pour un visiteur, le bouton « Connexions » du panneau Outils
n’avait aucun style. Aucun changement métier ni de droits.

## Architecture et validation par fichier

Présentation uniquement. Aucun contrat API, schéma, secret, route ou parcours d’autorisation
modifié. Points 9 à 14 du skill : seule l’UI est concernée ; le reste est sans objet.

| Fichier                                                             | Responsabilité, checklist et test                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/presentation/components/ui/phone-disclosure.tsx`               | Composant commun : un bouton qui replie un contenu sur téléphone (`aria-expanded`, `aria-controls`), Échap le referme et rend le focus ; fermeture par un toucher extérieur en option                                                                                                                                                                                               |
| `graph-tools-toggle.tsx`                                            | « Outils » utilise le composant commun (même rendu ; gagne Échap)                                                                                                                                                                                                                                                                                                                   |
| `tree-workspace-header.tsx`                                         | Les actions passent dans le composant commun : en ligne sur ordinateur (`display: contents`), menu « Actions de l’arbre » sur téléphone, refermé par un toucher extérieur ; « Inviter » reçoit un nom accessible ; ses tailles compactes passent d’`!important` à une classe                                                                                                        |
| `tree-workspace-page.tsx`, `workspace.css`                          | En-tête sur une ligne (57 px) ; la colonne des membres devient un bouton flottant de 44 px en haut à droite du graphe, qui ouvre la même liste en tiroir                                                                                                                                                                                                                            |
| `graph-tool-trigger.ts`, les 4 panneaux d’outils, `TreeConnections` | Une seule définition du style des boutons d’outils, appliquée aussi au « Connexions » des visiteurs ; la règle des 44 px couvre aussi les `summary`                                                                                                                                                                                                                                 |
| `icon.tsx`                                                          | Icône « … » (`Ellipsis`) du menu                                                                                                                                                                                                                                                                                                                                                    |
| `tests/e2e/mobile-tree-workspace.spec.ts`                           | Écrit avant la correction (rouge : en-tête de 113 px) : à 360 et 412 px, propriétaire et visiteur, en-tête d’au plus 60 px, graphe sur toute la largeur, menu avec toutes les actions autorisées en 44 px, Échap et toucher extérieur, liste des membres ouverte puis fermée, « Connexions » du visiteur stylé en 44 px, axe ; sur ordinateur, actions en ligne et colonne de 40 px |
| Captures `tree-empty-mobile`, `tour-phone-360/412-connections`      | Régénérées et revues à l’œil. Aucune capture sur ordinateur modifiée                                                                                                                                                                                                                                                                                                                |

Le contrôle axe se fait menu fermé : un menu déroulant ouvert recouvre les boutons du graphe
en dessous, ce qu’axe compte comme des cibles trop serrées.

« Outils » ne se referme pas par un toucher extérieur : ses outils ouvrent des panneaux flottants
ailleurs dans la page, qu’un toucher refermerait.

## Hors périmètre

Colonne des contrôles de zoom et mode paysage : lot 5.

Commit proposé : `fix(ui): fit the tree workspace header and members list on phones` — patch.
