import { performance } from 'node:perf_hooks'
import { it } from 'vitest'
import { layoutNodes } from '@/presentation/graph/layout-family-graph'
import { generatedFamily } from '@tests/support/graph-fixtures'

const MEMBERS = 500
const WARM_UP_RUNS = 3
const MEASURED_RUNS = 20

it(`lays out a generated family of ${MEMBERS} members`, () => {
  const family = generatedFamily(MEMBERS)
  const run = () => layoutNodes(family.nodes, family.edges)
  for (let index = 0; index < WARM_UP_RUNS; index += 1) run()
  const timings = Array.from({ length: MEASURED_RUNS }, () => {
    const start = performance.now()
    run()
    return performance.now() - start
  }).sort((a, b) => a - b)
  const median = timings[Math.floor(MEASURED_RUNS / 2)] ?? 0
  process.stdout.write(
    `layoutNodes, ${family.nodes.length} nodes: median ${median.toFixed(1)} ms over ${MEASURED_RUNS} runs\n`,
  )
})
