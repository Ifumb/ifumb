import type { Page } from '@playwright/test'
import { registerThroughUi } from '@tests/e2e/support/accounts'
import { expect, test } from '@tests/e2e/support/fixtures'
import { seedMember, seedUnion } from '@tests/support/seed-family'
import { seedTree } from '@tests/support/seed-trees'

/** The points of an edge's path, in the order it is drawn. */
async function pathPoints(page: Page, edgeId: string): Promise<{ x: number; y: number }[]> {
  const path = page.locator(`.react-flow__edge[data-id="${edgeId}"] path`).first()
  await expect(path).toHaveAttribute('d', /\S/)
  const numbers = ((await path.getAttribute('d')) ?? '').match(/-?\d+(\.\d+)?/g) ?? []
  const points: { x: number; y: number }[] = []
  for (let index = 0; index + 1 < numbers.length; index += 2) {
    points.push({
      x: Math.round(Number(numbers[index])),
      y: Math.round(Number(numbers[index + 1])),
    })
  }
  return points
}

/** The height of an edge's horizontal segment: the y its path holds for more than one point. */
async function barHeight(page: Page, edgeId: string): Promise<number> {
  const inner = (await pathPoints(page, edgeId)).slice(1, -1).map(({ y }) => y)
  const repeated = inner.find((y, index) => inner.indexOf(y) !== index)
  if (repeated === undefined) throw new Error(`No horizontal segment in ${edgeId}`)
  return repeated
}

/** Where an edge leaves its source. */
const startX = async (page: Page, edgeId: string) => (await pathPoints(page, edgeId))[0]?.x

test('a member with two unions stands between both partners and leaves for each union from its own point', async ({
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

  const towardsFirst = `edge_parent_${first}_${rose}`
  const towardsSecond = `edge_parent_${second}_${rose}`
  expect(await barHeight(page, `edge_parent_${first}_${jeanRobert}`)).toBe(
    await barHeight(page, towardsFirst),
  )
  expect(await barHeight(page, `edge_parent_${second}_${yao}`)).toBe(
    await barHeight(page, towardsSecond),
  )
  expect(await startX(page, towardsFirst)).toBeLessThan((await startX(page, towardsSecond))!)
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
