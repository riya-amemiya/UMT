import { trimEndCharacters } from "@/String/trimEndCharacters";

const SLASHES_ONLY_PATTERN = /^\/+$/;

/**
Joins multiple path segments into a single path,
normalizing slashes between segments.

Leading slash of the first segment is preserved.
Trailing slash of the last segment is preserved.
All intermediate slashes are normalized to a single slash.

@param segments - The path segments to join
@returns The joined and normalized path

@example
```typescript
joinPath("https://example.com/", "/api/", "/users");
// "https://example.com/api/users"

joinPath("/a/", "/b/", "/c");
// "/a/b/c"

joinPath("a", "b", "c");
// "a/b/c"
```
*/
export const joinPath = (...segments: string[]): string => {
  if (segments.length <= 1) {
    return segments[0] ?? "";
  }

  const lastIndex = segments.length - 1;
  const normalized: string[] = [];
  for (const [index, originalSegment] of segments.entries()) {
    let segment = originalSegment;
    if (index > 0) {
      segment = segment.replace(/^\/+/, "");
    }
    if (index < lastIndex) {
      segment = trimEndCharacters(segment, "/");
    }
    if (segment.length > 0) {
      normalized.push(segment);
    }
  }

  // The loop strips a first or last segment of slashes only to nothing.
  const first = segments[0];
  const last = segments[lastIndex];
  const leading = SLASHES_ONLY_PATTERN.test(first) ? first : "";
  const trailing = SLASHES_ONLY_PATTERN.test(last) ? last : "";
  return normalized.length === 0
    ? leading || trailing
    : leading + normalized.join("/") + trailing;
};
