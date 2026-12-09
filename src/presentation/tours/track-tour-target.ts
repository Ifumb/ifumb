import type { Driver } from 'driver.js'

// reason: React Flow déplace ses nœuds par transform, sans événement scroll/resize du navigateur.
// driver.js recalcule le côté de la flèche à chaque refresh (exécuté à l'image suivante) : un
// dernier refresh une fois la cible immobile évite de garder une flèche calculée en plein mouvement.
export function trackTourTarget(tour: Driver): () => void {
  let frame = 0
  let previous = ''
  let settled = true
  const update = () => {
    const bounds = tour.getActiveElement()?.getBoundingClientRect()
    const position = bounds ? [bounds.x, bounds.y, bounds.width, bounds.height].join(':') : ''
    if (position !== previous) {
      previous = position
      settled = false
      tour.refresh()
    } else if (!settled) {
      settled = true
      tour.refresh()
    }
    frame = requestAnimationFrame(update)
  }
  frame = requestAnimationFrame(update)
  return () => cancelAnimationFrame(frame)
}
