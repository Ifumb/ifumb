import { driver, type PopoverDOM } from 'driver.js'
import { TOUR_STEPS, type TourId } from './tour-steps'
import { rememberTour } from './tour-storage'
import { FOREIGN_TOUR_TARGET, showForeignTourStep } from './tour-foreign-step'
import { trackTourTarget } from './track-tour-target'
import { createTargetRevealer, isReachable } from './reveal-tour-target'

function labelPopover(popover: PopoverDOM) {
  popover.closeButton.setAttribute('aria-label', 'Fermer la visite')
  popover.progress.setAttribute('aria-live', 'polite')
  popover.wrapper.setAttribute('aria-modal', 'true')
}

function labelTarget(element: Element | undefined) {
  // reason: driver.js ajoute aria-expanded même aux cartes et listes non interactives.
  if (!element?.matches('button, a, summary, [role="button"]')) {
    element?.removeAttribute('aria-expanded')
  }
}

// reason: les options du moteur restent ensemble pour comparer directement le thème au legacy.
export function startTour(tourId: TourId): () => void {
  const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const cancellation = new AbortController()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const revealer = createTargetRevealer(document)
  const steps = TOUR_STEPS[tourId]
    .filter(
      (step) =>
        isReachable(document.querySelector(step.target), document) ||
        step.target === FOREIGN_TOUR_TARGET,
    )
    .map(({ target, ...popover }) => ({ element: target, popover }))
  if (!steps.length) return () => {}
  // reason: sur téléphone, une cible peut dormir dans un panneau replié ; on l'ouvre d'abord, et
  // une étape dont la cible reste invisible est sautée plutôt que de pointer dans le vide.
  const show = async (from: number, direction: 1 | -1) => {
    for (let index = from; index >= 0 && index < steps.length; index += direction) {
      const target = steps[index]?.element
      const visible = await revealer.show(target ? document.querySelector(target) : null)
      if (cancellation.signal.aborted) return
      if (!visible) continue
      if (tour.isActive()) tour.moveTo(index)
      else tour.drive(index)
      return
    }
    if (direction === 1) tour.destroy()
  }
  const tour = driver({
    animate: !reducedMotion,
    smoothScroll: !reducedMotion,
    overlayOpacity: 0.55,
    popoverClass: 'ifumb-tour-popover',
    showProgress: true,
    progressText: 'Étape {{current}} sur {{total}}',
    nextBtnText: 'Suivant →',
    prevBtnText: '← Retour',
    doneBtnText: 'Terminer',
    steps,
    onPopoverRender: labelPopover,
    onHighlighted: labelTarget,
    onNextClick: () => {
      if (tourId === 'tree-cross-tree' && tour.isFirstStep()) {
        void showForeignTourStep(tour, cancellation.signal)
      } else void show((tour.getActiveIndex() ?? 0) + 1, 1)
    },
    onPrevClick: () => void show((tour.getActiveIndex() ?? 0) - 1, -1),
    onDestroyed: () => {
      stopTracking()
      cancellation.abort()
      revealer.restore()
      rememberTour(tourId)
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    },
  })
  const stopTracking = trackTourTarget(tour)
  void show(0, 1)
  return () => {
    cancellation.abort()
    tour.destroy()
  }
}
