import { describe, expect, it } from 'vitest'
import { privateTreeAccess, treeReturnPath } from '@/presentation/mappers/private-tree-access'
import { safeRedirectTarget } from '@/presentation/security/safe-redirect'

const TREE_ID = 'tree-42'

const redirectOf = (href: string) =>
  new URL(href, 'https://ifumb.test').searchParams.get('redirect')

describe('privateTreeAccess', () => {
  it('brings the visitor back to the tree after signing in or registering', () => {
    const access = privateTreeAccess(TREE_ID, false)
    expect(redirectOf(access.login)).toBe(`/tree/${TREE_ID}`)
    expect(redirectOf(access.register)).toBe(`/tree/${TREE_ID}`)
    expect(access.returnPath).toBe(treeReturnPath(TREE_ID))
  })

  it('carries a return path the sign-in accepts as same-origin', () => {
    const access = privateTreeAccess(TREE_ID, false)
    expect(safeRedirectTarget(redirectOf(access.login))).toBe(`/tree/${TREE_ID}`)
  })

  it('encodes an identifier so it cannot break out of the query', () => {
    const access = privateTreeAccess('a&redirect=//evil.test', false)
    expect(redirectOf(access.login)).toBe('/tree/a&redirect=//evil.test')
  })

  it('starts a visitor without an account on registration, a signed-in one on a new tree', () => {
    expect(privateTreeAccess(TREE_ID, false).startOwn).toBe('/register')
    expect(privateTreeAccess(TREE_ID, true).startOwn).toBe('/trees/new')
  })
})
