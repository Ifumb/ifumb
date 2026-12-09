import { describe, expect, it } from 'vitest'
import { toTreeExplorationViewModel } from '@/presentation/mappers/explore-view-models'
import { siteStructuredData, toJsonLd } from '@/presentation/seo/site-structured-data'
import { treeDescription } from '@/presentation/seo/tree-description'
import {
  MAX_SHARE_TITLE_LENGTH,
  toTreeShareCardViewModel,
} from '@/presentation/share/tree-share-card'
import { pageOf } from '@/core/shared/page'
import { PageRequest } from '@/core/shared/value-objects/page-request'
import { aPublicTree } from '@tests/support/explore-fixtures'

describe('treeDescription', () => {
  it('keeps the description the owner wrote', () => {
    expect(
      treeDescription({ name: 'Famille Diallo', description: ' Nos aïeux. ', memberCount: 3 }),
    ).toBe('Nos aïeux.')
  })

  it.each([null, '', '   '])('builds a sentence when the description is %j', (description) => {
    expect(treeDescription({ name: 'Famille Diallo', description, memberCount: 1 })).toBe(
      'Arbre généalogique Famille Diallo sur IFUMB : 1 membre.',
    )
  })
})

describe('toTreeShareCardViewModel', () => {
  it('shows the name, the owner and size, and the cultures of a public tree', () => {
    const tree = aPublicTree({ tribes: ['Bekwe'], ethnicities: ['Fang'], memberCount: 12 })

    expect(toTreeShareCardViewModel(tree)).toEqual({
      name: 'Famille Diallo',
      byline: 'par Awa Diallo · 12 membres',
      cultures: 'Fang · Bekwe',
    })
  })

  it('leaves the cultures out when no member records any', () => {
    expect(toTreeShareCardViewModel(aPublicTree()).cultures).toBeNull()
  })

  it('cuts a name too long for the card with an ellipsis', () => {
    const { name } = toTreeShareCardViewModel(aPublicTree({ name: 'Famille '.repeat(20) }))

    expect([name.length <= MAX_SHARE_TITLE_LENGTH, name.endsWith('…')]).toEqual([true, true])
  })
})

describe('public tree cards', () => {
  it('treat an empty description as none', () => {
    const exploration = {
      criteria: {},
      trees: pageOf([aPublicTree({ description: '  ' })], 1, PageRequest.of(1, 20)),
      facets: { tribes: [], ethnicities: [] },
    }

    expect(toTreeExplorationViewModel(exploration).trees[0]?.description).toBeNull()
  })
})

describe('siteStructuredData', () => {
  it('describes the site and its publisher with absolute URLs', () => {
    const data = siteStructuredData(new URL('https://www.ifumb.app'))

    expect(data['@graph'].map((node) => [node['@type'], node.url])).toEqual([
      ['Organization', 'https://www.ifumb.app/'],
      ['WebSite', 'https://www.ifumb.app/'],
    ])
  })

  it('escapes < so that no value can close the script element', () => {
    expect(toJsonLd({ name: '</script><script>' })).toBe('{"name":"\u003c/script>\u003cscript>"}')
  })
})
