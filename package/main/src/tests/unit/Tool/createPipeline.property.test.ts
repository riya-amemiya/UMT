import { anything, array, assert, func, property } from "fast-check";

import { createPipeline } from "@/Tool/createPipeline";

const transformerArbitrary = func<[unknown], unknown>(anything());

describe("createPipeline properties", () => {
  it("returns the stored value untouched when called without a transformer", async () => {
    await assert(
      property(anything(), (value) => {
        expect(createPipeline(value)()).toBe(value);
      }),
    );
  });

  it("applies the transformers from first to last", async () => {
    await assert(
      property(anything(), array(transformerArbitrary), (value, functions) => {
        let pipeline = createPipeline(value);
        let expected = value;
        for (const function_ of functions) {
          pipeline = pipeline(function_);
          expected = function_(expected);
          expect(pipeline()).toBe(expected);
        }
      }),
    );
  });

  it("composes two steps into one", async () => {
    await assert(
      property(
        anything(),
        transformerArbitrary,
        transformerArbitrary,
        (value, first, second) => {
          expect(createPipeline(value)(first)(second)()).toBe(
            createPipeline(value)((input) => second(first(input)))(),
          );
        },
      ),
    );
  });

  it("leaves the original pipeline reusable after a transformation", async () => {
    await assert(
      property(anything(), array(transformerArbitrary), (value, functions) => {
        const pipeline = createPipeline(value);
        expect(functions.map((function_) => pipeline(function_)())).toEqual(
          functions.map((function_) => function_(value)),
        );
        expect(pipeline()).toBe(value);
      }),
    );
  });
});
