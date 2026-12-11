import type { TreeRole, TreeVisibility } from '@/core/entities/tree'

export const VISIBILITY_LABELS: Readonly<Record<TreeVisibility, string>> = {
  PRIVATE: 'Privé',
  SHARED: 'Partagé',
  PUBLIC: 'Public',
}

export const ROLE_LABELS: Readonly<Record<TreeRole, string>> = {
  OWNER: 'Propriétaire',
  EDITOR: 'Éditeur',
  VIEWER: 'Lecteur',
}

/** French agreement: the singular form for 0 and 1, the plural one from 2. */
export function agreeWith<T>(count: number, singular: T, plural: T): T {
  return count > 1 ? plural : singular
}

export function memberCountLabel(count: number): string {
  return `${count} ${agreeWith(count, 'membre', 'membres')}`
}
