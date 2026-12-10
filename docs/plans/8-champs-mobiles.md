# Champs de saisie à 16 px sur téléphone

Lot 2 de l’audit mobile du 9 décembre 2026. Tous les champs de saisie étaient en 14 px, et la
recherche « Centrer sur un membre » du graphe en 12 px. Sous 16 px, Safari sur iOS zoome dans la
page dès qu’on touche un champ, et elle reste zoomée ensuite : connexion, inscription, fiches,
unions, réglages, journal, recherche. Aucun changement métier.

## Architecture et validation par fichier

Présentation uniquement. Aucun contrat API, schéma, secret, route ou parcours d’autorisation
modifié. Points 9 à 14 du skill : seule l’UI est concernée ; le reste est sans objet.

| Fichier                                                        | Responsabilité, checklist et test                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/globals.css`                                          | Règle de base des champs : 16 px sous 768 px, 14 px au-dessus                                                                                                                                                                                                                     |
| `src/presentation/styles/workspace.css`                        | Recherche du graphe : 16 px sous 768 px, 12 px au-dessus                                                                                                                                                                                                                          |
| `tests/e2e/mobile-fields.spec.ts`                              | Écrit avant la correction (rouge sur `/login`) : à 390 px, chaque champ visible fait au moins 16 px sur les 14 écrans qui en ont ; pas de défilement horizontal à 360 px sur l’ajout de membre, la nouvelle union et le graphe ; axe ; sur ordinateur, les champs restent à 14 px |
| Captures `tree-empty-mobile`, `tour-phone-360/412-connections` | Régénérées pour la recherche du graphe agrandie, revues à l’œil. Aucune capture sur ordinateur modifiée                                                                                                                                                                           |

Option écartée : `maximum-scale=1` dans la balise `viewport`. Elle supprime le zoom automatique
mais empêche aussi d’agrandir avec deux doigts sur Android, ce qui contrevient à WCAG 1.4.4.

Les cases à cocher, les boutons radio, le sélecteur des outils du graphe (un bouton) et les
libellés gardent leur taille.

Commit proposé : `fix(ui): use 16px form fields on phones to stop iOS zoom` — patch.
