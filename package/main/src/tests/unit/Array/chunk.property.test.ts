import { anything, array, assert, integer, property } from "fast-check";

import { chunk } from "@/Array/chunk";

describe("chunk properties", () => {
  it("restores the input when the chunks are concatenated", async () => {
    await assert(
      property(
        array(anything()),
        integer({ min: 1, max: 20 }),
        (values, size) => {
          expect(chunk(values, size).flat()).toEqual(values);
        },
      ),
    );
  });

  it("fills every chunk except possibly the last one", async () => {
    await assert(
      property(
        array(integer()),
        integer({ min: 1, max: 20 }),
        (values, size) => {
          const chunks = chunk(values, size);
          expect(chunks).toHaveLength(Math.ceil(values.length / size));
          for (const part of chunks.slice(0, -1)) {
            expect(part).toHaveLength(size);
          }
          expect(chunks.at(-1)?.length ?? 1).toBeGreaterThan(0);
        },
      ),
    );
  });
});
