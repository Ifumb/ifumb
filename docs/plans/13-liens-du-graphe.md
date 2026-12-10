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

## Lot B : une mise en page qui connaît les couples (0.1.8)

Le lot A est en production depuis la 0.1.7. Ce lot change où les cartes sont placées, pas ce qu'elles montrent : aucun changement de données, de route, de contrat d'API ni de droits.

### Objectif

Un arbre généalogique classique :

- deux conjoints sont côte à côte sur la même ligne, sans autre carte entre eux ;
- l'union est posée juste sous le couple, au milieu des deux conjoints ;
- les enfants descendent de l'union, comme aujourd'hui ;
- une personne qui a plusieurs unions, comme Rose Adèle, est placée entre ses conjoints, chacun de son côté.

### Approche retenue : dagre sur des blocs de couple

On garde dagre, mais on ne lui donne plus les membres et les unions un par un : on lui donne des **blocs**.

1. **Former les blocs.** Deux membres sont dans le même bloc s'ils sont les deux parents d'une même union, et de proche en proche : Jean-Robert, Rose Adèle et Yao Honoré forment un seul bloc. Un membre sans conjoint forme un bloc à lui seul. Une union à un seul parent reste dans le bloc de ce parent.
2. **Ordonner chaque bloc.** Dans le cas courant, les unions d'un bloc forment une chaîne (A–B, B–C) : on la suit d'un bout à l'autre. Quand une personne a trois conjoints ou plus, elle est au milieu, ses conjoints répartis à sa gauche et à sa droite dans l'ordre de ses unions. Un cas plus tordu (une boucle) suit un parcours en largeur, dans un ordre stable. Chaque bloc a la largeur de ses cartes, séparées par un petit écart.
3. **Placer les blocs avec dagre.** Un bloc est relié au bloc de chaque enfant de ses unions. dagre range les blocs en lignes et réduit les croisements, ce qu'il fait bien ; il n'a plus à deviner qui va avec qui.
4. **Déplier les blocs.** Les cartes d'un bloc sont posées côte à côte, alignées par le haut sur leur ligne. Chaque union est posée sous son couple, au milieu des deux conjoints (sous son parent pour une union à un seul parent), dans une bande dont la hauteur laisse place aux couloirs du lot A.

**Pourquoi pas les deux autres pistes.**

- **ELK** apporterait une dépendance lourde et un calcul asynchrone pour un gain incertain : lui non plus ne connaît pas les couples, il faudrait les lui décrire de la même façon.
- **Un placement entièrement maison** devrait refaire la réduction des croisements, la partie la plus difficile, que dagre fait déjà.

Les blocs gardent dagre pour ce qu'il sait faire et ajoutent seulement ce qu'il ignore.

**Première étape : un prototype jetable.** Avant le code définitif, un prototype vérifie l'approche sur les arbres de test décrits plus bas. Si un critère d'acceptation n'est pas tenu, je m'arrête et je te présente ce que j'ai observé avant de changer d'approche.

### Décisions

- **Une ligne, un haut commun.** Toutes les cartes d'une même ligne ont le même haut, même quand une carte est plus haute (badge de branche, bouton pivot). Aujourd'hui dagre les centre, ce qui décale les cartes plus hautes vers le haut.
- **Le tracé du lot A ne change pas.** Les barres au-dessus d'une union deviennent courtes, puisque les conjoints sont voisins. Les couloirs séparent toujours les deux unions de Rose Adèle, dont les barres se touchent sous sa carte.
- **Les écarts viennent des constantes.** L'écart entre conjoints et la hauteur de la bande des unions sont dérivés de `graph-dimensions.ts`, comme `RANK_GAP`.
- **Toujours calculé sur le serveur**, par la même fonction `layoutNodes`, pour l'arbre, le mode pivot et les branches d'autres arbres fusionnées.
- **L'ordre du clavier ne change pas de règle** : de haut en bas, puis de gauche à droite. Les conjoints étant voisins, on passe désormais d'un conjoint à l'autre.
- **Pas d'interrupteur pour revenir à l'ancienne mise en page.** En cas de problème en production, on revient au déploiement précédent sur Vercel. Garder deux mises en page ferait vivre du code mort.

### Arbres de test

Ils servent au prototype, aux tests unitaires et à la mesure de temps. Tous les noms sont inventés : aucune donnée de ton arbre réel ne va dans le dépôt.

| Arbre                                              | Ce qu'il vérifie                                                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Quatre générations, déjà utilisé par les tests e2e | Le cas simple ne régresse pas.                                                                                                |
| Copie anonymisée de la structure de la capture     | Une personne à trois unions (dont un divorce), une union à un seul parent, des frères et sœurs mariés dans d'autres familles. |
| Remariages en chaîne                               | A–B, B–C, C–D sur la même ligne.                                                                                              |
| Une personne à quatre conjoints                    | La répartition à gauche et à droite.                                                                                          |
| Cousins mariés entre eux                           | Un bloc qui a deux blocs parents.                                                                                             |
| Une branche d'un autre arbre fusionnée             | Le pont entre les deux arbres.                                                                                                |
| Arbre généré de 500 membres                        | La mesure de temps.                                                                                                           |

### Critères d'acceptation, vérifiés par des tests

- deux conjoints sont voisins sur leur ligne : aucune carte entre eux ;
- une union à deux parents est sous son couple, entre leurs deux centres ;
- aucune carte n'en chevauche une autre ;
- aucun segment de lien ne traverse une carte qui n'est ni son départ ni son arrivée ;
- toutes les cartes d'une ligne ont le même haut ;
- la même entrée donne toujours la même mise en page ;
- le temps de mise en page de l'arbre de 500 membres, mesuré avant et après, reste du même ordre de grandeur. La mesure est faite par un script lancé à la main et notée ici, pas par un test chronométré, qui serait instable en CI.

### Fichiers

| Fichier                                               | Responsabilité et test                                                                                                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `presentation/graph/couple-blocks.ts` (nouveau)       | Fonctions pures : former les blocs, ordonner chaque bloc, calculer sa largeur. Tests : chaîne, personne à quatre conjoints, union à un seul parent, membre seul, boucle, ordre stable.               |
| `presentation/graph/layout-family-graph.ts`           | `layoutNodes` passe par les blocs : dagre sur les blocs, puis dépliage en cartes et en unions, avec un haut commun par ligne. Les deux fonctions publiques ne changent pas de signature.             |
| `presentation/graph/graph-dimensions.ts`              | Écart entre conjoints, hauteur de la bande des unions.                                                                                                                                               |
| `tests/support/graph-fixtures.ts` (nouveau)           | Les arbres de test ci-dessus.                                                                                                                                                                        |
| `tests/unit/presentation/family-graph-layout.test.ts` | Les critères d'acceptation, vérifiés sur chaque arbre de test, avec un petit module de géométrie (boîtes des cartes, segments des liens selon le tracé du lot A).                                    |
| `scripts/measure-layout.ts` (nouveau)                 | Mesure du temps sur l'arbre de 500 membres, lancée avant et après.                                                                                                                                   |
| Tests e2e                                             | `graph-edges.spec.ts` : les conjoints de Rose sont voisins de sa carte. Mode pivot, branches et visites guidées repassent tels quels. Captures de référence mises à jour après vérification à l'œil. |
| `opening-frame.ts`                                    | Sans changement prévu. Ses lignes reposent sur le haut des cartes, qui devient commun à toute une ligne : je vérifie que la vue d'ouverture reste juste.                                             |

### Points à protéger

- le centrage sur un membre ;
- le mode pivot et ses générations ;
- les branches d'autres arbres fusionnées dans le graphe ;
- les visites guidées et leurs ancres ;
- l'ordre du clavier ;
- la vue d'ouverture ;
- les captures de référence ;
- le tracé du lot A.

Tous sont couverts par les tests existants, qui doivent passer sans être modifiés, à l'exception des captures.

### Étapes

1. Arbres de test et mesure de temps de la mise en page actuelle.
2. Prototype sur les arbres de test, et point d'arrêt si un critère n'est pas tenu.
3. `couple-blocks.ts` et ses tests.
4. Nouvelle `layoutNodes` et tests des critères d'acceptation.
5. Mesure de temps après, notée dans ce plan.
6. Tests e2e, captures de référence, vérification à l'œil sur ordinateur et sur téléphone.
7. Contrôle complet, puis commit et release 0.1.8 sur ton accord.

### Réalisation

Ce qui a changé par rapport au plan, et pourquoi :

- **Une passe de haut en bas après dagre.** Le prototype l'a montré : dagre voit un bloc comme une seule boîte et ne sait pas de laquelle de ses unions vient un enfant. Les enfants de Rosine se retrouvaient sous la mauvaise union, et deux cousins du côté opposé à leurs parents. `couple-layout.ts` reprend donc chaque ligne, de haut en bas. Chaque bloc se place sous les unions dont viennent ses membres, et un couple est lu de droite à gauche quand cela rapproche chacun de ses parents. dagre garde le choix des lignes et la position des blocs sans parents.
- **Les frères et sœurs centrés sous leur union.** `row-packing.ts` place les éléments d'une ligne au plus près de l'endroit voulu. Ceux qui se gênent forment un groupe centré sur la moyenne de leurs positions voulues, au lieu de partir tous du même côté. Les unions d'un même couple qui tomberaient au même endroit sont écartées par la même fonction.
- **Plus de trois conjoints.** Une personne n'a que deux voisins. Avec trois conjoints ou plus, il y a donc forcément une carte entre elle et certains d'entre eux. Le critère vérifié devient : entre deux conjoints, il n'y a que d'autres conjoints de l'un d'eux.
- **La mesure de temps** passe par `pnpm measure:layout` (`vitest.measure.config.ts`, `tests/measure/`) plutôt que par un script séparé. Vitest résout les alias du projet et `server-only`, et la mesure reste hors de la CI.
- **La branche d'un autre arbre** n'a pas d'arbre de test unitaire : la fusion produit des nœuds ordinaires, et le test e2e des branches ainsi que la capture de la visite « membre étranger » la couvrent.

Mesures, médiane sur 20 passes, arbre généré de 500 membres et 180 unions :

| Mise en page                                    | Temps          |
| ----------------------------------------------- | -------------- |
| Avant (dagre sur chaque membre et chaque union) | environ 400 ms |
| Après (blocs de couple et passe de haut en bas) | environ 145 ms |

Sur les cinq arbres de test, l'ancienne mise en page manque trois critères : une union entre ses deux parents (deux fois) et un haut commun par ligne. La nouvelle les tient tous.

## Lot C : un point de départ par union (0.1.9)

### Constat

Une carte n'a qu'un point de départ pour ses liens : le milieu de son bord bas. Une personne qui a plusieurs unions envoie donc tous ses liens par le même trait vertical, et on ne voit plus quel lien mène à quelle union. Le lot A a séparé les barres en hauteur, mais pas les traits verticaux.

### Décisions

- **Un point de départ par union.** Les liens d'une personne vers ses unions partent de points répartis le long du bas de sa carte, dans l'ordre des unions de gauche à droite. À position égale, l'identifiant du lien départage, pour que le dessin reste le même d'un rendu à l'autre.
- **Une seule union, rien ne change.** Le lien part du milieu de la carte.
- **Écart borné par la carte.** L'écart entre deux points est une constante de `graph-dimensions`. Quand les unions sont nombreuses, il se resserre pour que tous les points restent sur la largeur de la carte, avec une marge à chaque bord.
- **Calcul fait côté client, à partir des positions affichées,** comme celui des barres du lot A : une carte déplacée à la main ou un filtre qui cache une union recalcule les points de départ. Les barres tiennent compte de ces points pour leur étendue, donc pour leurs couloirs.
- **L'union sur la barre de ses parents.** La barre qui relie deux parents passe par le milieu de leur union, et chaque lien entre dans l'union par son côté : le symbole est posé sur la ligne entre les deux parents, sans petit trait vertical. Une barre qui croiserait une autre union de sa ligne, ou qui doit prendre un couloir à part, reste au-dessus de son union, comme au lot A.
- **L'union au-dessus de ses enfants.** Deux couples voisins sont plus proches que la largeur de deux cartes : leurs enfants, écartés pour ne pas se toucher, ne tombaient plus sous leur union, et le lien vers eux faisait un crochet. En fin de mise en page, chaque union de deux parents glisse le long de la ligne de ses parents jusqu'au-dessus de ses enfants (`union-centring.ts`). Elle reste entre les points de départ de ses parents, à une marge de chacun, et à l'écart des autres unions de sa rangée ; quand elle ne peut pas aller jusqu'au bout, elle s'arrête au plus près. Une union d'un seul parent reste sous lui, pour que son lien descende droit.
- **Mise en page inchangée pour les cartes.** Seuls les unions et le tracé des liens bougent.

### Fichiers

| Fichier                                                    | Changement                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/presentation/graph/edge-exits.ts`                     | Nouveau : décalage du point de départ de chaque lien                                 |
| `src/presentation/graph/edge-lanes.ts`                     | L'étendue d'une barre part des points de départ décalés                              |
| `src/presentation/graph/graph-dimensions.ts`               | `EDGE_EXIT` : écart entre deux points, marge au bord de la carte                     |
| `src/presentation/components/family-graph/flow-nodes.ts`   | Calcule les décalages et les passe à chaque lien                                     |
| `src/presentation/components/family-graph/family-edge.tsx` | Le lien part du point décalé                                                         |
| `src/presentation/graph/union-centring.ts`                 | Nouveau : chaque union glisse au-dessus de ses enfants, sur la ligne de ses parents  |
| `tests/unit/presentation/union-centring.test.ts`           | Nouveau : déplacement, butée près d'un parent, autre union, parent seul, cas de Rose |
| `tests/unit/presentation/edge-exits.test.ts`               | Nouveau : une, deux, trois unions et plus ; ordre ; liens des enfants inchangés      |
| `tests/e2e/graph-edges.spec.ts`                            | Les liens de Rose partent de points distincts, dans l'ordre de ses unions            |

### Vérification

Tests unitaires, test e2e de Rose, captures de référence revues à l'œil, puis le contrôle complet.
