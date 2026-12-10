const TRIGGER_BASE =
  'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs shadow-sm transition-colors'
const TRIGGER_IDLE = 'border-earth-sand bg-white text-gray-700 hover:bg-gray-50'
const TRIGGER_ACTIVE = 'border-brand bg-brand text-white'

/** Look of the buttons that open a graph tool, shared by every tool of the « Outils » column. */
export function graphToolTriggerClassName(active = false, activeLook = TRIGGER_ACTIVE): string {
  return `${TRIGGER_BASE} ${active ? activeLook : TRIGGER_IDLE}`
}
