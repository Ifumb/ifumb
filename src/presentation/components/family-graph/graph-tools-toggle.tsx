import type { ReactNode } from 'react'
import { PhoneDisclosure } from '@/presentation/components/ui/phone-disclosure'

/** On a phone, the graph's tool buttons collapse behind « Outils » instead of covering the canvas. */
export function GraphToolsToggle({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <PhoneDisclosure
      id="graph-tools-panel"
      label="Outils"
      icon="tools"
      showLabel
      className="graph-tools-toggle"
      buttonClassName="graph-tools-toggle-button"
      panelClassName="graph-side-tools"
    >
      {children}
    </PhoneDisclosure>
  )
}
