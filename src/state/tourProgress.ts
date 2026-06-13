/**
 * Persistence for the Guided Tour's "already completed" flag.
 *
 * First-visit logic (in App): the cinematic intro always plays; afterwards the
 * Guided Tour autostarts ONLY if it hasn't been completed before. Completing or
 * skipping the tour sets the flag so it never autostarts again — though the
 * user can always replay it manually.
 */

const KEY = 'black-hole-guided-tour-completed'

export function isTourCompleted(): boolean {
  try {
    return localStorage.getItem(KEY) === 'true'
  } catch {
    return false
  }
}

export function markTourCompleted() {
  try {
    localStorage.setItem(KEY, 'true')
  } catch {
    /* ignore */
  }
}
