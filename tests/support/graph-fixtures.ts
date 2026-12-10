import type {
  GraphEdge,
  MemberNodeData,
  UnionNodeData,
} from '@/presentation/graph/family-graph-types'
import {
  memberNodeId,
  unionNodeId,
  type UnlaidGraph,
  type UnlaidNode,
} from '@/presentation/graph/family-graph-view-models'

/** A union as a test tree writes it: its parents and its children, by first name. */
type UnionSpec = Readonly<{ parents: readonly string[]; children?: readonly string[] }>

function memberData(name: string, bridged: boolean): MemberNodeData {
  return {
    kind: 'member',
    name,
    firstName: name,
    lastName: null,
    pivotMemberId: null,
    href: `/tree/t/member/${name}` as MemberNodeData['href'],
    initial: name.charAt(0),
    lifespan: null,
    tribesLabel: null,
    photoSrc: null,
    approximate: false,
    pending: null,
    relativeGenerationLabel: null,
    tribes: [],
    ethnicities: [],
    gender: null,
    generation: 0,
    foreign: null,
    bridgeLinks: bridged
      ? [{ linkId: `link_${name}`, treeName: 'Autre arbre', expanded: false }]
      : [],
  }
}

function unionData(id: string): UnionNodeData {
  return {
    kind: 'union',
    typeLabel: 'Mariage',
    href: `/tree/t/union/${id}` as UnionNodeData['href'],
    label: id,
    icon: 'heart',
    pending: null,
    foreign: null,
  }
}

/**
 * A tree from its unions; every member named in them becomes a card. `bridged` members carry a
 * bridge to another tree, which makes their card taller.
 */
export function familyOf(
  unions: readonly UnionSpec[],
  bridged: readonly string[] = [],
): UnlaidGraph {
  const names = [
    ...new Set(unions.flatMap((union) => [...union.parents, ...(union.children ?? [])])),
  ]
  const nodes: UnlaidNode[] = [
    ...names.map((name) => ({
      id: memberNodeId(name),
      data: memberData(name, bridged.includes(name)),
    })),
    ...unions.map((_, index) => ({ id: unionNodeId(`u${index}`), data: unionData(`u${index}`) })),
  ]
  const edges: GraphEdge[] = unions.flatMap((union, index) => {
    const unionId = unionNodeId(`u${index}`)
    return [
      ...union.parents.map((parent) => ({
        id: `edge_parent_u${index}_${parent}`,
        source: memberNodeId(parent),
        target: unionId,
      })),
      ...(union.children ?? []).map((child) => ({
        id: `edge_child_u${index}_${child}`,
        source: unionId,
        target: memberNodeId(child),
      })),
    ]
  })
  return { nodes, edges }
}

/** Grandparents, two children, three grandchildren, one great-grandchild. */
export const FOUR_GENERATIONS = familyOf([
  { parents: ['Alpha'], children: ['Moussa', 'Sekou'] },
  { parents: ['Moussa', 'Awa'], children: ['Fatou'] },
  { parents: ['Fatou'], children: ['Ibrahima'] },
])

/**
 * The shape of the tree the lot B plan started from, with invented names: one person with three
 * unions (two partners and one alone), single parents, in-laws marrying into the family, and a
 * taller card bridged to another tree.
 */
export const THREE_UNIONS = familyOf(
  [
    { parents: ['Elise', 'Anselme'], children: ['Dieudonne', 'Rosine'] },
    { parents: ['Jonas'], children: ['Marie'] },
    { parents: ['Dieudonne'], children: ['Oriane', 'Lise'] },
    { parents: ['Robert', 'Rosine'], children: ['Cedric'] },
    { parents: ['Rosine'], children: ['Prudence'] },
    { parents: ['Rosine', 'Yann'], children: ['Germain', 'Ingrid'] },
    { parents: ['Marie', 'Elkie'], children: ['Noa', 'Eli'] },
    { parents: ['Cedric', 'Therese'], children: ['Hugo'] },
    { parents: ['Prudence'], children: ['Lucie'] },
  ],
  ['Jonas'],
)

/** A, B, C and D, each married to the next one. */
export const REMARRIAGE_CHAIN = familyOf([
  { parents: ['Ana', 'Ben'], children: ['Kid1'] },
  { parents: ['Ben', 'Cleo'], children: ['Kid2'] },
  { parents: ['Cleo', 'Dan'], children: ['Kid3'] },
])

/** One person with four partners, a child with each. */
export const FOUR_PARTNERS = familyOf([
  { parents: ['Hub', 'P1'], children: ['C1'] },
  { parents: ['Hub', 'P2'], children: ['C2'] },
  { parents: ['Hub', 'P3'], children: ['C3'] },
  { parents: ['Hub', 'P4'], children: ['C4'] },
])

/** Two cousins marry: their couple has two parent families. */
export const COUSINS = familyOf([
  { parents: ['Grand', 'Granny'], children: ['Uncle', 'Aunt'] },
  { parents: ['Uncle', 'UncleWife'], children: ['CousinA'] },
  { parents: ['Aunt', 'AuntHusband'], children: ['CousinB'] },
  { parents: ['CousinA', 'CousinB'], children: ['Baby'] },
])

/**
 * A generated family of about `size` members: couples over several generations, some
 * remarriages and single parents, with a fixed seed so every run lays out the same tree.
 */
export function generatedFamily(size: number): UnlaidGraph {
  let seed = 42
  const random = () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
    return seed / 2_147_483_648
  }
  const unions: UnionSpec[] = []
  let count = 0
  const person = () => `p${count++}`
  let generation = [person(), person()]
  while (count < size) {
    const next: string[] = []
    for (let index = 0; index < generation.length && count < size; index += 1) {
      const parent = generation[index] ?? person()
      const partner = random() < 0.85 ? person() : null
      const children = Array.from({ length: 1 + Math.floor(random() * 3) }, person)
      unions.push({ parents: partner ? [parent, partner] : [parent], children })
      next.push(...children)
      if (partner && random() < 0.1) {
        const second = person()
        const half = [person()]
        unions.push({ parents: [partner, second], children: half })
        next.push(...half)
      }
    }
    generation = next
  }
  return familyOf(unions)
}
