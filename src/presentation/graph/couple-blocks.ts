import type { GraphEdge } from '@/presentation/graph/family-graph-types'

/** Members laid side by side on one row, left to right, with the unions between them. */
export type CoupleBlock = Readonly<{
  id: string
  members: readonly string[]
  /** Unions whose every parent is in this block; a union without a parent forms its own block. */
  unions: readonly string[]
}>

type GraphShape = Readonly<{
  memberIds: readonly string[]
  unionIds: readonly string[]
  edges: readonly GraphEdge[]
}>

/** The parents of each union, in the order the edges list them. */
export function parentsByUnion(shape: GraphShape): ReadonlyMap<string, readonly string[]> {
  const unions = new Set(shape.unionIds)
  const members = new Set(shape.memberIds)
  const parents = new Map<string, string[]>(shape.unionIds.map((id) => [id, []]))
  for (const edge of shape.edges) {
    if (unions.has(edge.target) && members.has(edge.source))
      parents.get(edge.target)?.push(edge.source)
  }
  return parents
}

/**
 * Groups members into blocks: two members belong together when they are the parents of one
 * union, and so on from partner to partner. Blocks come out in the order of their first member.
 */
export function coupleBlocks(shape: GraphShape): CoupleBlock[] {
  const parents = parentsByUnion(shape)
  const partners = partnerLinks(shape.memberIds, shape.unionIds, parents)
  const order = new Map(shape.memberIds.map((id, index) => [id, index] as const))
  const blockOf = new Map<string, number>()
  const blocks: { members: string[]; unions: string[] }[] = []

  for (const memberId of shape.memberIds) {
    if (blockOf.has(memberId)) continue
    const component = componentOf(memberId, partners)
    component.forEach((id) => blockOf.set(id, blocks.length))
    blocks.push({ members: orderWithinBlock(component, partners, order), unions: [] })
  }
  for (const unionId of shape.unionIds) {
    const first = parents.get(unionId)?.[0]
    const index = first === undefined ? undefined : blockOf.get(first)
    if (index === undefined) blocks.push({ members: [], unions: [unionId] })
    else blocks[index]?.unions.push(unionId)
  }
  return blocks.map((block, index) => ({ id: `block_${index}`, ...block }))
}

/** Each member's partners, in the order of the unions that join them. */
function partnerLinks(
  memberIds: readonly string[],
  unionIds: readonly string[],
  parents: ReadonlyMap<string, readonly string[]>,
): ReadonlyMap<string, readonly string[]> {
  const links = new Map<string, string[]>(memberIds.map((id) => [id, []]))
  for (const unionId of unionIds) {
    const [first, ...others] = parents.get(unionId) ?? []
    if (first === undefined) continue
    for (const other of others) {
      if (!links.get(first)?.includes(other)) links.get(first)?.push(other)
      if (!links.get(other)?.includes(first)) links.get(other)?.push(first)
    }
  }
  return links
}

function componentOf(start: string, partners: ReadonlyMap<string, readonly string[]>): string[] {
  const seen = new Set([start])
  const queue = [start]
  for (let index = 0; index < queue.length; index += 1) {
    for (const partner of partners.get(queue[index] ?? '') ?? []) {
      if (seen.has(partner)) continue
      seen.add(partner)
      queue.push(partner)
    }
  }
  return queue
}

/**
 * Left to right within a block. A chain of partners (A–B, B–C) is followed from the end that
 * comes first; a person with three partners or more stands in the middle, partners shared out
 * left and right in the order of their unions; anything else follows a breadth-first walk.
 */
export function orderWithinBlock(
  component: readonly string[],
  partners: ReadonlyMap<string, readonly string[]>,
  order: ReadonlyMap<string, number>,
): string[] {
  if (component.length <= 2) return [...component].sort(byOrder(order))
  const degree = (id: string) => partners.get(id)?.length ?? 0
  const ends = component.filter((id) => degree(id) === 1).sort(byOrder(order))
  const isChain = ends.length === 2 && component.every((id) => degree(id) <= 2)
  if (isChain && ends[0] !== undefined) return walkChain(ends[0], partners)

  const hub = [...component].sort((a, b) => degree(b) - degree(a) || byOrder(order)(a, b))[0]
  const spokes = hub === undefined ? [] : (partners.get(hub) ?? [])
  const isStar = spokes.length === component.length - 1 && spokes.every((id) => degree(id) === 1)
  if (isStar && hub !== undefined) {
    const left = spokes.filter((_, index) => index % 2 === 1).reverse()
    const right = spokes.filter((_, index) => index % 2 === 0)
    return [...left, hub, ...right]
  }
  return componentOf([...component].sort(byOrder(order))[0] ?? '', partners)
}

function walkChain(start: string, partners: ReadonlyMap<string, readonly string[]>): string[] {
  const chain = [start]
  let previous: string | undefined
  let current = start
  for (;;) {
    const next = (partners.get(current) ?? []).find((id) => id !== previous)
    if (next === undefined) return chain
    chain.push(next)
    previous = current
    current = next
  }
}

const byOrder = (order: ReadonlyMap<string, number>) => (a: string, b: string) =>
  (order.get(a) ?? 0) - (order.get(b) ?? 0)
