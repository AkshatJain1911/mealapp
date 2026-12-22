/** "a", "a and b", "a, b and c". */
export function joinAnd(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** "Potatoes" → "potatoes", for names inside a sentence. */
export const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
