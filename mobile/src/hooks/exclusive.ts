/** Shared by the buttons of one form: true while one of their requests is in flight. */
export interface BusyLock {
  current: boolean;
}

/**
 * Runs `action` unless another action holding `lock` is still running, so a double tap (or tapping a
 * second button of the same form) sends one request. A ref, not state: two taps in one frame both see
 * the old state. Returns false when the call was skipped.
 */
export async function runExclusive(lock: BusyLock, action: () => Promise<void>): Promise<boolean> {
  if (lock.current) return false;
  lock.current = true;
  try {
    await action();
    return true;
  } finally {
    lock.current = false;
  }
}
