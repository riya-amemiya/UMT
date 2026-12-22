import {
  anything,
  assert,
  constantFrom,
  double,
  oneof,
  property,
  string,
} from "fast-check";

import { isEqual } from "@/Validate/isEqual";

const collidingValues: unknown[] = [
  0,
  -0,
  Number.NaN,
  "",
  "0",
  false,
  null,
  undefined,
  0n,
  [],
  [],
];

const valueArbitrary = () =>
  oneof(constantFrom(...collidingValues), string({ maxLength: 1 }), double());

describe("isEqual properties", () => {
  it("is an equivalence relation", async () => {
    await assert(
      property(
        valueArbitrary(),
        valueArbitrary(),
        valueArbitrary(),
        (first, second, third) => {
          expect(isEqual(first, first)).toBe(true);
          expect(isEqual(first, second)).toBe(isEqual(second, first));
          expect(
            isEqual(first, second) &&
              isEqual(second, third) &&
              !isEqual(first, third),
          ).toBe(false);
        },
      ),
    );
  });

  it("agrees with Set membership except for the sign of zero", async () => {
    await assert(
      property(valueArbitrary(), valueArbitrary(), (first, second) => {
        const hasSameSign =
          first !== 0 || second !== 0 || 1 / first === 1 / second;
        expect(isEqual(first, second)).toBe(
          new Set([first]).has(second) && hasSameSign,
        );
      }),
      {
        examples: [
          [0, -0],
          [Number.NaN, Number.NaN],
        ],
      },
    );
  });

  it("compares objects by reference", async () => {
    await assert(
      property(anything(), (value) => {
        const wrapper = [value];
        expect(isEqual(wrapper, wrapper)).toBe(true);
        expect(isEqual(wrapper, [value])).toBe(false);
        expect(isEqual(wrapper[0], value)).toBe(true);
      }),
    );
  });
});
