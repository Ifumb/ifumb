import { describe, expect, it } from 'vitest'
import {
  EXPLORE_CRUMB,
  MY_TREES_CRUMB,
  treeSection,
  treeTrail,
} from '@/presentation/navigation/breadcrumbs'
import { breadcrumbStructuredData } from '@/presentation/seo/breadcrumb-structured-data'

describe('treeSection', () => {
  it('puts a tree the reader owns or joined under their own trees', () => {
    expect(treeSection({ inViewerTrees: true })).toEqual(MY_TREES_CRUMB)
  })

  it('puts a tree read only because it is public under the exploration', () => {
    expect(treeSection({ inViewerTrees: false })).toEqual(EXPLORE_CRUMB)
  })
})

describe('treeTrail', () => {
  it('leads from the section to the tree', () => {
    expect(treeTrail({ id: 'tree_diallo', name: 'Famille Diallo', inViewerTrees: false })).toEqual([
      EXPLORE_CRUMB,
      { label: 'Famille Diallo', href: '/tree/tree_diallo' },
    ])
  })
})

describe('breadcrumbStructuredData', () => {
  it('lists every step with its position and absolute URL, the current page last', () => {
    const data = breadcrumbStructuredData(
      [EXPLORE_CRUMB],
      { label: 'Famille Diallo', path: '/tree/tree_diallo' },
      new URL('https://www.ifumb.app'),
    )

    expect(data.itemListElement.map(({ position, name, item }) => [position, name, item])).toEqual([
      [1, 'Explorer', 'https://www.ifumb.app/explore'],
      [2, 'Famille Diallo', 'https://www.ifumb.app/tree/tree_diallo'],
    ])
  })
})
