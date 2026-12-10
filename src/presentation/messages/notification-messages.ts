const NOTHING_TO_MARK_MESSAGE = 'Rien à marquer.'

export function markedAsReadMessage(marked: number): string {
  return marked > 0 ? `${marked} notification(s) marquée(s) comme lue(s).` : NOTHING_TO_MARK_MESSAGE
}
