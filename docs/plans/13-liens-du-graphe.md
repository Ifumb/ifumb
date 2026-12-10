# Liens du graphe

Demandé le 10 décembre 2026, après la release 0.1.6, sur une capture de l'arbre « IFUMB Y MUSAVU MBUMB ».

## Constat

Sur la capture, plusieurs liens qui n'ont rien à voir partagent le même segment horizontal :

- vers le bas, un seul trait court de Marie Eva à Thérèse : on ne sait pas vers quelle union descend chacun des cinq parents ;
- Jean-Robert, Rose Adèle et Yao Honoré rejoignent leurs trois unions par un même trait : on ne lit plus qui est uni à qui ;
- les barres « union → enfants » de deux unions voisines se prolongent l'une l'autre ;
- une union placée loin de ses parents tire de longs traits qui passent derrière d'autres cartes.

## Causes

1. **Le tracé.** Chaque lien utilise le type `smoothstep` de React Flow (`toFlowEdge`), qui place son horizontale à mi-hauteur entre son départ et son arrivée. Entre deux générations, tous les liens ont donc leur horizontale à la même hauteur et se superposent dès que leurs étendues se croisent.
2. **La mise en page.** dagre traite une union comme un nœud ordinaire, sur sa propre ligne. Il réduit les croisements, mais ne garde ni les conjoints côte à côte ni l'union entre eux.

Le lot A traite la cause 1, le lot B la cause 2. Chacun a sa propre release.

## Lot A : un tracé de lien maison (0.1.7)

Aucun changement de mise en page, de données, de route ni de contrat d'API.

### Décisions

- **Une barre par union.** Un lien parent → union descend du parent, puis rejoint son union par une barre horizontale propre à cette union, juste au-dessus d'elle. Un lien union → enfant part d'une barre propre à l'union, juste en dessous d'elle, puis descend vers l'enfant. Les liens d'une même union partagent leur barre, ceux de deux unions différentes jamais.
- **Des couloirs quand deux barres se chevauchent.** Entre deux générations, les barres sont rangées en couloirs : deux barres dont les étendues horizontales se recouvrent prennent des hauteurs différentes, décalées d'un pas fixe. Le rangement est glouton, de gauche à droite, donc stable d'un affichage à l'autre.
- **Calculé dans le navigateur, à partir des positions affichées.** Les cartes se déplacent quand le graphe est déverrouillé (`use-graph-positions.ts`). Des hauteurs calculées sur le serveur seraient fausses dès le premier déplacement. Le calcul est une fonction pure, qui prend les nœuds visibles et leurs positions courantes et rend la hauteur de barre de chaque lien. Elle suit donc aussi les filtres, le mode pivot et les branches d'autres arbres sans code de plus.
- **Assez de place entre les générations.** Si les couloirs d'un intervalle dépassent l'espace entre deux lignes, le dernier couloir s'arrête au bord de la carte au lieu de la traverser. L'espacement `ranksep` de dagre passe de 60 à la valeur qui laisse trois couloirs de chaque côté d'une union. C'est la seule retouche de la mise en page, et elle ne fait qu'agrandir les écarts.
- **Même apparence qu'aujourd'hui.** Même couleur, même épaisseur, mêmes angles arrondis. Les liens restent cachés aux technologies d'assistance (`aria-hidden`) : les fiches et les liens des cartes disent déjà chaque relation en texte.

### Fichiers

| Fichier                                                                  | Responsabilité et test                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `presentation/graph/edge-lanes.ts` (nouveau)                             | Fonction pure `edgeLanes(nodes, edges)` : regroupe les liens par union et par sens, calcule l'étendue de chaque barre, range les barres en couloirs, rend la hauteur de barre de chaque lien. Tests : barres d'une même union confondues, barres qui se chevauchent séparées, barres disjointes au même niveau, rangement stable, nœuds cachés ignorés, limite au bord de la carte. |
| `presentation/graph/graph-dimensions.ts`                                 | Pas entre couloirs, nombre de couloirs prévus, espace entre une barre et une carte.                                                                                                                                                                                                                                                                                                 |
| `presentation/graph/layout-family-graph.ts`                              | `ranksep` dérivé de ces constantes au lieu de 60 écrit en dur. Le test de mise en page existant reste valable.                                                                                                                                                                                                                                                                      |
| `presentation/components/family-graph/family-edge.tsx` (nouveau)         | Type de lien `family` : un tracé à angles arrondis dont l'horizontale passe à la hauteur reçue.                                                                                                                                                                                                                                                                                     |
| `presentation/components/family-graph/flow-nodes.ts`, `family-graph.tsx` | `toFlowEdge` passe la hauteur de barre au lien. Le canevas déclare `edgeTypes` et recalcule les couloirs quand les positions ou les nœuds visibles changent.                                                                                                                                                                                                                        |
| Tests e2e                                                                | Nouveau test : dans un arbre où deux unions de la même génération ont des étendues qui se recouvrent, leurs barres horizontales sont à des hauteurs différentes. Captures de référence de `ui-parity` mises à jour après vérification à l'œil.                                                                                                                                      |

### Vérification

Le contrôle complet (typecheck, lint, tests unitaires, audit, build, intégration, e2e), puis une vérification à l'œil sur l'arbre de la capture, sur ordinateur et sur téléphone.

## Lot B : une mise en page qui connaît les couples (esquisse)

Plan détaillé à rédiger après la livraison du lot A, et soumis à validation avant tout code.

### Objectif

Un arbre généalogique classique :

- les conjoints sont côte à côte sur la même ligne ;
- l'union est posée sur le trait qui les relie ;
- les enfants descendent du milieu de ce trait ;
- une personne qui a plusieurs unions, comme Rose Adèle, est placée entre ses conjoints successifs, ou à côté d'eux dans l'ordre des unions.

### Pistes, à départager par un prototype

1. **dagre avec contraintes.** Mettre les unions sur la ligne de leurs parents et regrouper un couple dans un sous-graphe. C'est le moins de changement, mais dagre gère mal l'ordre dans une ligne.
2. **ELK (`elkjs`), algorithme en couches.** Il propose des contraintes d'ordre et des ports, donc des liens qui partent du bon côté. C'est une nouvelle dépendance, plus lourde, avec un calcul asynchrone.
3. **Un placement dédié.** On place chaque génération en couples, puis on centre les enfants sous leur union. C'est le plus maîtrisé, mais c'est le plus de code à écrire et à tester.

### Points à protéger

- le centrage sur un membre ;
- le mode pivot et ses générations ;
- les branches d'autres arbres fusionnées dans le graphe ;
- les visites guidées et leurs ancres ;
- l'ordre du clavier, de haut en bas puis de gauche à droite ;
- les captures de référence ;
- le calcul sur le serveur, qui reste le seul lieu de mise en page ;
- le tracé du lot A, réutilisé tel quel.

### Critères d'acceptation esquissés

- aucun conjoint séparé de son union par une autre carte ;
- aucun lien qui traverse une carte ;
- l'arbre de la capture lisible sans zoom au-delà de la vue d'ouverture ;
- le temps de mise en page d'un arbre de 500 membres reste dans le même ordre de grandeur qu'aujourd'hui, mesuré avant et après.
