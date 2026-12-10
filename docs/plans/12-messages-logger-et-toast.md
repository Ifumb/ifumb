# Messages, logger et toast

Lot 6, demandé après l'activation des enregistrements en production (10 décembre 2026). Mesures de départ :

- 13 fichiers de messages dans `presentation/errors`, qui contiennent aussi les messages de succès ;
- « Votre session a expiré… » écrit 11 fois, « Cet arbre n'existe plus. » 10 fois, « Vous n'avez plus accès à cet arbre. » 8 fois, « Ce membre n'existe plus. » 5 fois, et sept autres textes écrits 2 ou 3 fois ;
- le type `Placement` (champ facultatif et message) déclaré 5 fois ;
- la même vérification de l'interrupteur d'écriture, suivie du même message, recopiée 31 fois dans les actions serveur ;
- 14 formulaires à un bouton qui recopient le même bloc d'erreur, et 16 endroits qui affichent un succès chacun à sa façon ;
- 8 appels `console.*` dispersés et la même fonction `describe(error)` recopiée dans 6 fichiers ;
- aucun toast.

Aucun changement de droits, de schéma, de route ni de contrat d'API.

## Décisions

- **Un logger n'affiche rien à l'utilisateur.** Il écrit pour l'équipe, dans les journaux de Vercel. Les messages destinés à l'utilisateur vivent dans un catalogue de textes, `presentation/messages`.
- **Le logger est un port du cœur** (`Logger`), implémenté par `ConsoleLogger` dans l'infrastructure. Celui-ci écrit une ligne JSON par événement, avec le niveau, l'événement et l'erreur. C'est le seul fichier autorisé à appeler `console` : la règle ESLint `no-console` l'impose partout ailleurs.
- **Le toast est maison**, sans dépendance. Une file de messages unique alimente une zone d'affichage. La zone de la page est remplacée par celle de la fenêtre superposée quand une fenêtre est ouverte : une fenêtre modale rend le reste de la page inerte, et un toast posé derrière ne serait ni cliquable ni annoncé.
- **Le succès part en toast** et disparaît seul après 6 secondes, avec une pause au survol et au focus. Le minuteur est une animation CSS que la feuille de style met en pause, sans écouteur de souris sur un élément non interactif. **Une erreur en toast reste affichée** jusqu'à ce qu'on la ferme.
- **Le résumé d'erreurs reste dans les formulaires à champs.** Il prend le focus et propose un lien vers chaque champ fautif, ce qu'un toast ne sait pas faire. Les erreurs des formulaires à un bouton et des panneaux du graphe passent en toast.
- **Les nombres de résultats des listes restent en ligne** (`role="status"`) : ce sont des états de la page, pas des retours d'action.

## Fichiers

| Fichier                                                                      | Responsabilité et test                                                                                                                                                                                          |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `presentation/messages/*` (ancien `presentation/errors`)                     | `common-messages.ts` porte les textes partagés, le type `MessagePlacement` et les erreurs d'accès à un arbre. Les fichiers par domaine l'importent. Test : aucun texte n'est écrit deux fois dans le catalogue. |
| `app/actions/write-guards.ts` et les actions                                 | Une seule fonction exécute l'écriture, ou rend l'état « enregistrements désactivés ». Les 31 copies disparaissent.                                                                                              |
| `core/use-cases/ports/logger.ts`, `infrastructure/logging/console-logger.ts` | Port et implémentation. Test : format de la ligne écrite.                                                                                                                                                       |
| Cas d'usage, mailers, stockage des photos, `auth.ts`                         | Reçoivent le logger au lieu d'appeler `console`. Les tests existants vérifient l'appel au logger.                                                                                                               |
| `eslint.config.mjs`                                                          | `no-console` en erreur, sauf pour `console-logger.ts`.                                                                                                                                                          |
| `presentation/feedback/toast-store.ts`                                       | File des toasts, fonction pure testée : ajout, limite de 3, fermeture, durée.                                                                                                                                   |
| `presentation/components/feedback/*`                                         | `ToastRegion`, `useActionToasts`, `FlashToast`.                                                                                                                                                                 |
| Formulaires, vues, panneaux du graphe, page de connexion                     | Branchés sur le toast. `StatusMessage` disparaît.                                                                                                                                                               |
| Tests e2e                                                                    | Les tests qui lisaient les messages en ligne lisent le toast. Nouveau test : toast sur ordinateur, sur téléphone et dans une fenêtre superposée, avec axe.                                                      |

## Factorisations faites en chemin

Le principe « aucune copie » a fait apparaître d'autres doublons, réglés dans le même lot :

| Fichier                                             | Ce qui a été factorisé                                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `presentation/forms/form-state.ts`                  | `readEntries` et `entriesOf` : la lecture et la validation d'un `FormData`, recopiées dans chaque action.                                         |
| `app/api/api-responses.ts`, `app/api/api-guards.ts` | Réponses sans cache, refus, 404, sondes de santé, et le prologue « utilisateur connecté et dans son quota » des routes du graphe.                 |
| `connections/[suggestionId]/suggestion-decision.ts` | Les routes « accepter » et « rejeter » d'une suggestion partagent une seule fabrique.                                                             |
| `infrastructure/mail/resend-delivery.ts`            | L'envoi Resend et la journalisation de ses échecs, recopiés dans les trois mailers.                                                               |
| `presentation/schemas/search-param-fields.ts`       | `parseQueryChoice` lit un choix fermé dans l'URL (résultats de revue et de suggestions).                                                          |
| `presentation/schemas/bulk-review-result.ts`        | La même fonction écrit et relit la requête de la revue groupée.                                                                                   |
| `components/family-graph/pair-tool-panel.tsx`       | « Chemin de parenté » et « Ancêtres communs » étaient deux copies à 80 % ; ils ne gardent que leur configuration et l'affichage de leur résultat. |
