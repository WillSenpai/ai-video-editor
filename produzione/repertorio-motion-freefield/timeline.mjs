/**
 * Sample against composition time, independent of playback order or wall clock.
 * Times are seconds and must share the same composition origin.
 */
export function progressAt(time, start, end) {
  if (![time, start, end].every(Number.isFinite) || end <= start) {
    throw new RangeError('Expected finite time and a positive interval');
  }

  return Math.max(0, Math.min(1, (time - start) / (end - start)));
}

/** Frame is local to the composition or Remotion Sequence containing the cue. */
export function progressAtFrame(frame, fps, start, end) {
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new RangeError('Expected a positive frame rate');
  }

  return progressAt(frame / fps, start, end);
}
