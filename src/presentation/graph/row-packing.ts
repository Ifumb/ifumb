/** Something to place on a row: its width and the left edge it would like. */
export type RowItem = Readonly<{ width: number; wantedLeft: number }>

/**
 * Left edges for items kept in the given order, `gap` apart, each as near as it can be to where
 * it wants to be. Items that would overlap are merged into one group, centred on the average of
 * what its items want, so siblings spread around their parents instead of to one side of them.
 */
export function packRow(items: readonly RowItem[], gap: number): number[] {
  type Group = { first: number; width: number; offsetsSum: number; count: number; left: number }
  const groups: Group[] = []
  items.forEach((item, index) => {
    let group: Group = {
      first: index,
      width: item.width,
      offsetsSum: item.wantedLeft,
      count: 1,
      left: item.wantedLeft,
    }
    let previous = groups.at(-1)
    while (previous && previous.left + previous.width + gap > group.left) {
      groups.pop()
      const shift = previous.width + gap
      const offsetsSum = previous.offsetsSum + group.offsetsSum - group.count * shift
      const count = previous.count + group.count
      group = {
        first: previous.first,
        width: previous.width + gap + group.width,
        offsetsSum,
        count,
        left: offsetsSum / count,
      }
      previous = groups.at(-1)
    }
    groups.push(group)
  })

  const lefts: number[] = []
  for (const group of groups) {
    let left = group.left
    const end = group.first + group.count
    for (let index = group.first; index < end; index += 1) {
      lefts.push(left)
      left += (items[index]?.width ?? 0) + gap
    }
  }
  return lefts
}
