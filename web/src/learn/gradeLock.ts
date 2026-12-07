/**
 * Lock that lets each card on screen be graded once (review P13 M2). The first grading takes it. A grading that
 * failed gives it back so that the learner can try again. A grading that succeeded keeps it until another card is
 * on screen: React re-renders after the answer comes back, so the old key listener is still attached for a moment
 * and a second key press in that gap would otherwise send a second answer for the same card.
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
