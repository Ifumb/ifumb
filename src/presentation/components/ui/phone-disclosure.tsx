'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '@/presentation/components/ui/icon'

type PhoneDisclosureProps = Readonly<{
  /** Id of the panel, named by the button's `aria-controls` (the guided tour relies on it). */
  id: string
  label: string
  icon: IconName
  /** Show the label next to the icon; otherwise it only names the button for assistive tech. */
  showLabel?: boolean
  /** Close when the person presses outside, as a menu does. Off for a panel whose tools open
   * floating panels elsewhere on the page, which a press there must not close. */
  closeOnOutsidePress?: boolean
  className: string
  buttonClassName: string
  panelClassName: string
  children: ReactNode
}>

/**
 * On a phone, content that would permanently cover the screen collapses behind one button
 * (module: mobile parity); on a wide screen the button stays hidden and the content shows as
 * before. Plain state and a class, not a native `<details>`: current browsers give a closed
 * `<details>`'s content `content-visibility: hidden` internally, which an author override on the
 * content itself cannot defeat regardless of its own `display`. Escape closes it and gives focus
 * back to its button.
 */
export function PhoneDisclosure({
  id,
  label,
  icon,
  showLabel = false,
  closeOnOutsidePress = false,
  className,
  buttonClassName,
  panelClassName,
  children,
}: PhoneDisclosureProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    if (closeOnOutsidePress) document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, closeOnOutsidePress])

  return (
    <div ref={root} className={className}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={showLabel ? undefined : label}
        title={showLabel ? undefined : label}
        onClick={() => setOpen((value) => !value)}
        className={buttonClassName}
      >
        <Icon name={icon} size={showLabel ? 14 : undefined} />
        {showLabel && label}
      </button>
      <div
        id={id}
        className={open ? panelClassName : `${panelClassName} phone-disclosure-collapsed`}
      >
        {children}
      </div>
    </div>
  )
}
