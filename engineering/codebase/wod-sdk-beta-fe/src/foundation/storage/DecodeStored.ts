// The one decode step the persistence surfaces share: a value that comes back from outside this code — storage
// written by older code, another app or a hand edit, or a peer tab's message — is checked before it is adopted as `T`.

/** Accepts a stored JSON value as `T`, or answers `undefined` for a shape it does not recognise. */
export type PersistentDecoder<T> = (stored: unknown) => T | undefined;

/**
 * Decodes `stored` through `decode`: the decoded value, or `undefined` when `decode` rejects it or throws. Without
 * `decode` the value is trusted as `T`. Never throws; the caller picks the fallback for a rejection.
 */
export function decodeStored<T>(stored: unknown, decode?: PersistentDecoder<T>): T | undefined {
  if (decode === undefined) return stored as T;

  try {
    return decode(stored);
  } catch {
    return undefined;
  }
}
