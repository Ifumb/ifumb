import type { CSSProperties, ReactNode } from 'react'
import {
  SITE_CALL,
  SITE_EYEBROW,
  SITE_NAME,
  SITE_PROMISE_LINES,
  SITE_TAGLINE,
} from '@/presentation/seo/site-identity'
import { SHARE_PALETTE } from '@/presentation/share/share-card-theme'
import type { TreeShareCardViewModel } from '@/presentation/share/tree-share-card'

// reason: these trees are drawn by the image renderer, which only lays out flex boxes with inline
// styles — no class names, no CSS variables, and every box with several children needs `flex`.

const TREE_EYEBROW = 'Arbre généalogique public'

type ShareCardFrameProps = Readonly<{ eyebrow: string; host: string; children: ReactNode }>

/** The share card of the site itself: the landing promise beside a small family tree. */
export function SiteShareCard({ host }: Readonly<{ host: string }>) {
  return (
    <ShareCardFrame eyebrow={SITE_EYEBROW} host={host}>
      <div style={{ display: 'flex', flexDirection: 'column', fontSize: 68, lineHeight: 1.1 }}>
        {SITE_PROMISE_LINES.map((line) => (
          <span key={line}>{line}</span>
        ))}
        <span style={{ color: SHARE_PALETTE.brand, fontStyle: 'italic' }}>{SITE_CALL}</span>
      </div>
    </ShareCardFrame>
  )
}

/** The share card of a public tree: its name, owner, size and cultures, never a member. */
export function TreeShareCard({
  tree,
  host,
}: Readonly<{ tree: TreeShareCardViewModel; host: string }>) {
  return (
    <ShareCardFrame eyebrow={TREE_EYEBROW} host={host}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <span style={{ fontSize: 72, lineHeight: 1.08 }}>{tree.name}</span>
        <span style={{ fontSize: 30, color: SHARE_PALETTE.muted }}>{tree.byline}</span>
        {tree.cultures && (
          <span style={{ fontSize: 30, fontStyle: 'italic', color: SHARE_PALETTE.brand }}>
            {tree.cultures}
          </span>
        )}
      </div>
    </ShareCardFrame>
  )
}

/** The app icon: the initial of the name on terracotta, with the gold point of the landing. */
export function AppIcon({ size }: Readonly<{ size: number }>) {
  const point = Math.round(size * 0.14)
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        background: SHARE_PALETTE.brand,
        borderRadius: Math.round(size * 0.22),
      }}
    >
      <span style={{ color: SHARE_PALETTE.paper, fontSize: size * 0.72, fontWeight: 600 }}>
        {SITE_NAME.charAt(0)}
      </span>
      <div
        style={{
          width: point,
          height: point,
          marginLeft: Math.round(size * 0.02),
          marginTop: Math.round(size * 0.3),
          borderRadius: point,
          background: SHARE_PALETTE.accent,
        }}
      />
    </div>
  )
}

function ShareCardFrame({ eyebrow, host, children }: ShareCardFrameProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        width: '100%',
        height: '100%',
        padding: '72px 80px',
        background: SHARE_PALETTE.paper,
        color: SHARE_PALETTE.ink,
      }}
    >
      <FamilySketch />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 22 }}>
        <Point size={14} color={SHARE_PALETTE.brand} />
        <span style={{ fontWeight: 600, letterSpacing: 4, textTransform: 'uppercase' }}>
          {eyebrow}
        </span>
      </div>
      <div style={{ display: 'flex', maxWidth: 660 }}>{children}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20 }}>
        <span
          style={{
            fontSize: FOOTER.nameSize,
            fontWeight: 600,
            letterSpacing: 2,
            color: SHARE_PALETTE.brand,
          }}
        >
          {SITE_NAME}
        </span>
        <span
          style={{
            fontSize: FOOTER.taglineSize,
            marginBottom: baselineShift(FOOTER.nameSize, FOOTER.taglineSize),
            color: SHARE_PALETTE.muted,
          }}
        >
          {SITE_TAGLINE} · {host}
        </span>
      </div>
    </div>
  )
}

const FOOTER = { nameSize: 36, taglineSize: 24 } as const

/**
 * Share of the font size that a text box of Source Serif 4 keeps below its baseline, measured on a
 * rendered card.
 * reason: the renderer does not know text baselines — `alignItems: 'baseline'` aligns the bottoms
 * of the boxes, which puts a smaller text lower. Boxes are aligned at the bottom on purpose, and
 * the smaller one is raised by the difference of what each keeps below its baseline.
 */
const BELOW_BASELINE_RATIO = 1 / 3

function baselineShift(largerSize: number, smallerSize: number): number {
  return Math.round((largerSize - smallerSize) * BELOW_BASELINE_RATIO)
}

// A three-generation family drawn like the app's graph: a couple, their three children, and two
// grandchildren under the middle one, who stands out in terracotta.
const SKETCH = { left: 730, top: 96, node: 68, line: 4 } as const
const NODES: readonly (readonly [x: number, y: number, highlighted?: boolean])[] = [
  [110, 40],
  [330, 40],
  [60, 200],
  [220, 200, true],
  [380, 200],
  [150, 360],
  [290, 360],
]
const LINES: readonly (readonly [x1: number, y1: number, x2: number, y2: number])[] = [
  [110, 40, 330, 40],
  [220, 40, 220, 120],
  [60, 120, 380, 120],
  [60, 120, 60, 200],
  [220, 120, 220, 200],
  [380, 120, 380, 200],
  [220, 200, 220, 290],
  [150, 290, 290, 290],
  [150, 290, 150, 360],
  [290, 290, 290, 360],
]

function FamilySketch() {
  return (
    <div
      style={{
        display: 'flex',
        position: 'absolute',
        left: SKETCH.left,
        top: SKETCH.top,
        width: 440,
        height: 440,
      }}
    >
      {LINES.map(([x1, y1, x2, y2]) => (
        <div
          key={`${x1}-${y1}-${x2}-${y2}`}
          style={{
            position: 'absolute',
            left: Math.min(x1, x2) - SKETCH.line / 2,
            top: Math.min(y1, y2) - SKETCH.line / 2,
            width: Math.abs(x2 - x1) + SKETCH.line,
            height: Math.abs(y2 - y1) + SKETCH.line,
            background: SHARE_PALETTE.sand,
          }}
        />
      ))}
      {NODES.map(([x, y, highlighted]) => (
        <div key={`${x}-${y}`} style={nodeStyle(x, y, highlighted === true)} />
      ))}
    </div>
  )
}

function nodeStyle(x: number, y: number, highlighted: boolean): CSSProperties {
  return {
    position: 'absolute',
    left: x - SKETCH.node / 2,
    top: y - SKETCH.node / 2,
    width: SKETCH.node,
    height: SKETCH.node,
    borderRadius: SKETCH.node,
    border: `${SKETCH.line}px solid ${highlighted ? SHARE_PALETTE.brand : SHARE_PALETTE.sand}`,
    background: highlighted ? SHARE_PALETTE.brand : SHARE_PALETTE.paper,
  }
}

function Point({ size, color }: Readonly<{ size: number; color: string }>) {
  return <div style={{ width: size, height: size, borderRadius: size, background: color }} />
}
