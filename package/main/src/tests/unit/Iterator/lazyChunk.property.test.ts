import { anything, array, assert, integer, nat, property } from "fast-check";

import { lazyChunk } from "@/Iterator/lazyChunk";

const chunkSize = integer({ min: 1, max: 8 });

describe("lazyChunk properties", () => {
  it("restores the source when the chunks are concatenated", async () => {
    await assert(
      property(array(anything()), chunkSize, (values, size) => {
        expect([...lazyChunk(new Set(values.entries()), size)].flat(1)).toEqual(
          [...values.entries()],
        );
      }),
    );
  });

  it("fills every chunk except possibly the last one", async () => {
    await assert(
      property(array(anything()), chunkSize, (values, size) => {
        const lengths = [...lazyChunk(values, size)].map(
          (chunk) => chunk.length,
        );
        expect(lengths).toHaveLength(Math.ceil(values.length / size));
        expect(lengths.slice(0, -1).every((length) => length === size)).toBe(
          true,
        );
        expect(lengths.at(-1) ?? 1).toBeGreaterThan(0);
      }),
    );
  });

  it("pulls only the values of the requested chunks from an endless source", async () => {
    await assert(
      property(chunkSize, nat(10), (size, requested) => {
        let pulled = 0;
        function* naturals() {
          while (true) {
            yield pulled++;
          }
        }
        const chunks = lazyChunk(naturals(), size);
        expect(pulled).toBe(0);
        for (let index = 0; index < requested; index++) {
          expect(chunks.next().value).toEqual(
            Array.from({ length: size }, (_, offset) => index * size + offset),
          );
          expect(pulled).toBe((index + 1) * size);
        }
      }),
    );
  });
});
