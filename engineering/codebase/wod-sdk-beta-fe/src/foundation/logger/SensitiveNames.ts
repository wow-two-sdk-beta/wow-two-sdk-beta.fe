/** Provides the name fragments of a credential; a key or parameter whose normalized name contains one is masked. */
export const SensitiveNameFragments: ReadonlyArray<string> = Object.freeze([
  'token',
  'secret',
  'password',
  'passwd',
  'authorization',
  'apikey',
  'cookie',
  'credential',
  'session',
  'otp',
  'signature',
  'ticket',
]);

/** Lowercases a name and strips `-` and `_`, so `X-Api-Key`, `api_key` and `apiKey` compare equal. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[-_]/gu, '');
}

const Fragments: ReadonlySet<string> = new Set(SensitiveNameFragments);

/**
 * Checks a name against a list: an entry from {@link SensitiveNameFragments} matches any name containing it,
 * every other entry matches the whole name. Both sides are normalized. Internal; not barrelled.
 */
export function matchesName(name: string, entries: ReadonlyArray<string>): boolean {
  const normalized = normalizeName(name);
  return entries.some((entry) => {
    const part = normalizeName(entry);
    if (part === '') return false;
    return Fragments.has(part) ? normalized.includes(part) : normalized === part;
  });
}
