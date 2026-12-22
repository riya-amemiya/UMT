import {
  anything,
  array,
  assert,
  boolean,
  constantFrom,
  date as dateArbitrary,
  double,
  func,
  map as mapArbitrary,
  nat,
  object as objectArbitrary,
  oneof,
  property,
  set as setArbitrary,
  string,
  uint8Array,
} from "fast-check";

import { isPlainObject } from "@/Object/isPlainObject";

describe("isPlainObject properties", () => {
  it("accepts every object literal and null-prototype object, whatever its keys are", async () => {
    await assert(
      property(objectArbitrary({ withNullPrototype: true }), (object) => {
        expect(isPlainObject(object)).toBe(true);
      }),
    );
  });

  it("accepts objects that inherit from an object literal at any distance", async () => {
    await assert(
      property(
        objectArbitrary({
          key: string().filter((key) => key !== "constructor"),
        }),
        nat(5),
        (object, distance) => {
          let child = object;
          for (let step = 0; step < distance; step++) {
            child = Object.create(child);
          }
          expect(isPlainObject(child)).toBe(true);
        },
      ),
    );
  });

  it("rejects primitives, functions, arrays and instances of other classes", async () => {
    class Custom {
      readonly content: unknown;

      constructor(content: unknown) {
        this.content = content;
      }
    }
    await assert(
      property(
        oneof(
          boolean(),
          double(),
          string(),
          constantFrom(null, undefined),
          func(anything()),
          array(anything()),
          dateArbitrary(),
          mapArbitrary(anything(), anything()),
          setArbitrary(anything()),
          uint8Array(),
          anything().map((content) => new Custom(content)),
          string().map((message) => new Error(message)),
        ),
        (value) => {
          expect(isPlainObject(value)).toBe(false);
        },
      ),
    );
  });
});
