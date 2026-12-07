/**
 * Lock that lets each card on screen be graded once (same as web/src/learn/gradeLock.ts, review P13 M2). The first
 * grading takes it. A grading that failed gives it back so that the learner can try again. A grading that succeeded
 * keeps it until another card is on screen, so that no tap or key press for that card sends a second answer.
 */
export interface GradeLock {
  /** Takes the lock for the card on screen; false if that card is already being graded or was graded. */
  take(): boolean;
  /** The answer came back. Only a failed one gives the lock back. */
  settle(graded: boolean): void;
  /** Another card (next card or new round) is on screen. */
  release(): void;
}

export function createGradeLock(): GradeLock {
  let held = false;
  return {
    take() {
      if (held) return false;
      held = true;
      return true;
    },
    settle(graded) {
      if (!graded) held = false;
    },
    release() {
      held = false;
    },
  };
}
