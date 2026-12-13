export interface TextSegment {
  text: string;
  placeholder: boolean;
}

const PLACEHOLDER = /\[[^\]\n]{1,40}\]/g;

/**
 * Splits text into plain runs and bracketed placeholders such as [X%], [number]
 * or [add volume]. The report marks these so nobody copies an invented number.
 */
export function splitPlaceholders(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  for (const match of input.matchAll(PLACEHOLDER)) {
    const index = match.index ?? 0;
    if (index > lastIndex) segments.push({ text: input.slice(lastIndex, index), placeholder: false });
    segments.push({ text: match[0], placeholder: true });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < input.length) segments.push({ text: input.slice(lastIndex), placeholder: false });
  return segments;
}

export function hasPlaceholder(input: string): boolean {
  return /\[[^\]\n]{1,40}\]/.test(input);
}
