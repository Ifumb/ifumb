import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, test } from '@tests/e2e/support/fixtures'
import { seedMember, seedUnion } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

/** The height of an edge's horizontal segment: the y its path holds for more than one point. */
async function barHeight(page: Page, edgeId: string): Promise<number> {
  const path = page.locator(`.react-flow__edge[data-id="${edgeId}"] path`).first()
  await expect(path).toHaveAttribute('d', /\S/)
  const d = (await path.getAttribute('d')) ?? ''
  const numbers = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const ys = numbers.filter((_, index) => index % 2 === 1).map((y) => Math.round(y))
  const inner = ys.slice(1, -1)
  const repeated = inner.find((y, index) => inner.indexOf(y) !== index)
  if (repeated === undefined) throw new Error(`No horizontal segment in ${edgeId}: ${d}`)
  return repeated
}

test('a member with two unions stands between both partners and joins each union on its own bar', async ({
  page,
}) => {
  const owner = await registerThroughUi(page)
  const treeId = await seedTree({
    ownerEmail: owner.email,
    name: 'Famille Liens',
    visibility: 'PRIVATE',
  })
  const person = (firstName: string, gender: 'MALE' | 'FEMALE') =>
    seedMember(treeId, { firstName, lastName: 'Liens', gender })
  const jeanRobert = await person('Jean-Robert', 'MALE')
  const rose = await person('Rose', 'FEMALE')
  const yao = await person('Yao', 'MALE')
  const cedric = await person('Cédric', 'MALE')
  const germain = await person('Germain', 'MALE')
  const child = (childId: string) => [{ childId, filiation: 'BIOLOGICAL' as const }]
  const first = await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [jeanRobert, rose],
    children: child(cedric),
  })
  const second = await seedUnion(treeId, {
    type: 'MARRIAGE',
    parentIds: [rose, yao],
    children: child(germain),
  })

  await page.goto(`/tree/${treeId}`)

  const towardsFirst = await barHeight(page, `edge_parent_${first}_${rose}`)
  const towardsSecond = await barHeight(page, `edge_parent_${second}_${rose}`)
  expect(towardsFirst).not.toBe(towardsSecond)
  expect(await barHeight(page, `edge_parent_${first}_${jeanRobert}`)).toBe(towardsFirst)
  expect(await barHeight(page, `edge_parent_${second}_${yao}`)).toBe(towardsSecond)
  const cardBox = async (memberId: string) => {
    const box = await page.locator(`.react-flow__node[data-id="member_${memberId}"]`).boundingBox()
    if (!box) throw new Error(`No card for ${memberId}`)
    return box
  }
  const left = await cardBox(jeanRobert)
  const middle = await cardBox(rose)
  const right = await cardBox(yao)
  expect(left.y).toBe(middle.y)
  expect(right.y).toBe(middle.y)
  expect(middle.x - (left.x + left.width)).toBeLessThan(middle.width / 2)
  expect(right.x - (middle.x + middle.width)).toBeLessThan(middle.width / 2)
  await page.locator('.react-flow').screenshot({ path: test.info().outputPath('graph-edges.png') })
})
