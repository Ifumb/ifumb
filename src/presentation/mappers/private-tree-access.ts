import type { Route } from 'next'

const DASHBOARD: Route = '/dashboard'
const NEW_TREE: Route = '/trees/new'
const REGISTER: Route = '/register'
const EXPLORE: Route = '/explore'

/** The tree's own page: where a visitor lands back once signed in with the right account. */
export const treeReturnPath = (treeId: string): `/tree/${string}` => `/tree/${treeId}`

/** A sign-in or register page that brings the visitor back to the tree afterwards. */
const withReturn = (page: '/login' | '/register', treeId: string): Route =>
  `${page}?redirect=${encodeURIComponent(treeReturnPath(treeId))}` as Route

export type PrivateTreeAccess = Readonly<{
  login: Route
  register: Route
  returnPath: `/tree/${string}`
  dashboard: Route
  startOwn: Route
  explore: Route
}>

/** Every way out of the private-tree page; the sign-in ones carry the tree back. */
export function privateTreeAccess(treeId: string, signedIn: boolean): PrivateTreeAccess {
  return {
    login: withReturn('/login', treeId),
    register: withReturn('/register', treeId),
    returnPath: treeReturnPath(treeId),
    dashboard: DASHBOARD,
    // A visitor without an account starts their own tree by creating one.
    startOwn: signedIn ? NEW_TREE : REGISTER,
    explore: EXPLORE,
  }
}
