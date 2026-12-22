import {
  array,
  assert,
  bigInt,
  boolean,
  constantFrom,
  date,
  dictionary,
  double,
  float64Array,
  integer,
  letrec,
  map,
  oneof,
  property,
  set,
  shuffledSubarray,
  string,
  stringMatching,
  uint8Array,
} from "fast-check";

import { isDeepEqual } from "@/Validate/isDeepEqual";

const leaves: (string | number | boolean | null)[] = [
  0,
  1,
  "",
  "0",
  true,
  null,
];

// Few leaves and few keys make structurally equal pairs frequent. The JSON
// round trip keeps a tree free of references that occur twice, which
// isDeepEqual does not handle (see the failing test for shared references).
const jsonTree = () =>
  letrec<{ node: unknown; leaf: unknown }>((tie) => ({
    leaf: constantFrom(...leaves),
    node: oneof(
      { maxDepth: 3 },
      tie("leaf"),
      array(tie("node"), { maxLength: 2 }),
      dictionary(constantFrom("a", "b", "toString", "1"), tie("node"), {
        maxKeys: 2,
        noNullPrototype: true,
      }),
    ),
  })).node.map((tree): unknown => JSON.parse(JSON.stringify(tree)));

const cloneableValue = () =>
  oneof(
    jsonTree(),
    double(),
    bigInt(),
    date({ noInvalidDate: true }),
    stringMatching(/^[a-z]{1,5}$/).map((source) => new RegExp(source, "gi")),
    uint8Array(),
    set(double()),
    map(string(), jsonTree()),
    array(date({ noInvalidDate: true })),
  );

const canonicalText = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalText).join(",")}]`;
  }
  if (typeof value === "object" && value !== null) {
    return `{${Object.entries(value)
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalText(item)}`)
      .toSorted()
      .join(",")}}`;
  }
  return JSON.stringify(value);
};

describe("isDeepEqual properties", () => {
  it("agrees with comparing JSON texts with sorted keys for trees", async () => {
    await assert(
      property(jsonTree(), jsonTree(), (first, second) => {
        expect(isDeepEqual(first, second)).toBe(
          canonicalText(first) === canonicalText(second),
        );
      }),
    );
  });

  it("finds a structured clone equal, in both directions", async () => {
    await assert(
      property(cloneableValue(), (value) => {
        const clone = structuredClone(value);
        expect(isDeepEqual(value, clone)).toBe(true);
        expect(isDeepEqual(clone, value)).toBe(true);
        expect(isDeepEqual([value], [clone, clone])).toBe(false);
      }),
    );
  });

  it("is symmetric and transitive", async () => {
    await assert(
      property(jsonTree(), jsonTree(), jsonTree(), (first, second, third) => {
        expect(isDeepEqual(first, second)).toBe(isDeepEqual(second, first));
        expect(
          isDeepEqual(first, second) &&
            isDeepEqual(second, third) &&
            !isDeepEqual(first, third),
        ).toBe(false);
      }),
    );
  });

  it("notices a single changed leaf at any depth", async () => {
    await assert(
      property(
        jsonTree(),
        array(constantFrom("array", "object", "map")),
        (value, containers) => {
          const wrap = (leaf: unknown) => {
            let wrapped = leaf;
            for (const container of containers) {
              if (container === "array") {
                wrapped = [value, wrapped];
              } else if (container === "object") {
                wrapped = { wrapped };
              } else {
                wrapped = new Map([["wrapped", wrapped]]);
              }
            }
            return structuredClone(wrapped);
          };
          expect(isDeepEqual(wrap("before"), wrap("before"))).toBe(true);
          expect(isDeepEqual(wrap("before"), wrap("after"))).toBe(false);
        },
      ),
    );
  });

  it("ignores the insertion order of keys, map entries and set items", async () => {
    await assert(
      property(
        dictionary(string(), jsonTree(), { noNullPrototype: true }).filter(
          (value) =>
            !(
              Object.hasOwn(value, "__proto__") ||
              Object.hasOwn(value, "constructor")
            ),
        ),
        (value) => {
          const entries = Object.entries(value);
          const reversed = entries.toReversed();
          expect(isDeepEqual(value, Object.fromEntries(reversed))).toBe(true);
          expect(isDeepEqual(new Map(entries), new Map(reversed))).toBe(true);
          expect(
            isDeepEqual(
              new Set(Object.keys(value)),
              new Set(Object.keys(value).toReversed()),
            ),
          ).toBe(true);
        },
      ),
    );
  });

  it("compares arrays of primitives as multisets without strictOrder", async () => {
    await assert(
      property(
        array(constantFrom("a", "b", "c"), { maxLength: 4 }),
        array(constantFrom("a", "b", "c"), { maxLength: 4 }),
        shuffledSubarray([1, 2, 3, 4, 5]),
        (first, second, shuffled) => {
          expect(isDeepEqual(first, second, { strictOrder: false })).toBe(
            first.toSorted().join("") === second.toSorted().join(""),
          );
          expect(
            isDeepEqual(shuffled, shuffled.toSorted(), { strictOrder: false }),
          ).toBe(true);
          expect(isDeepEqual(shuffled, shuffled.toSorted())).toBe(
            shuffled.join("") === shuffled.toSorted().join(""),
          );
        },
      ),
    );
  });

  it("compares cyclic structures without overflowing the stack", async () => {
    await assert(
      property(jsonTree(), jsonTree(), (first, second) => {
        const makeCycle = (value: unknown) => {
          const node: { value: unknown; self?: unknown } = { value };
          node.self = [node];
          return node;
        };
        expect(isDeepEqual(makeCycle(first), makeCycle(second))).toBe(
          isDeepEqual(first, second),
        );
      }),
    );
  });

  // Every object is compared only once and then counted as equal to anything,
  // so the second occurrence of a shared reference is never checked.
  it.fails("checks an object again when it is referenced twice", async () => {
    await assert(
      property(integer(), integer(), (first, second) => {
        const shared = { value: first };
        expect(
          isDeepEqual([shared, shared], [{ value: first }, { value: second }]),
        ).toBe(first === second);
      }),
      { examples: [[1, 2]] },
    );
  });

  // The same shortcut answers true once an object was compared with a first
  // candidate, so objects in unordered arrays and in sets always match.
  it.fails("tells objects in unordered arrays and sets apart", async () => {
    await assert(
      property(boolean(), (isSet) => {
        const first = [{ a: 1 }, { a: 2 }];
        const second = [{ a: 3 }, { a: 4 }];
        expect(
          isSet
            ? isDeepEqual(new Set(first), new Set(second))
            : isDeepEqual(first, second, { strictOrder: false }),
        ).toBe(false);
      }),
      { examples: [[false], [true]] },
    );
  });

  // An own "constructor" key is taken for the class of the object, and two
  // equal values stored there are compared by reference.
  it.fails("finds clones equal that have a constructor key", async () => {
    await assert(
      property(jsonTree(), (value) => {
        const object = Object.fromEntries([["constructor", value]]);
        expect(isDeepEqual(object, structuredClone(object))).toBe(true);
      }),
      { examples: [[{}]] },
    );
  });

  // The key lookup uses "in", so the inherited __proto__ of the second object
  // stands in for the missing key and Object.prototype looks like {}.
  it.fails("does not find an own __proto__ key in an ordinary object", async () => {
    await assert(
      property(integer(), (value) => {
        expect(
          isDeepEqual(Object.fromEntries([["__proto__", {}]]), { b: value }),
        ).toBe(false);
      }),
      { examples: [[1]] },
    );
  });

  // Elements of typed arrays are compared with !==, so NaN differs from itself
  // although isDeepEqual uses Object.is everywhere else.
  it.fails("finds clones of float arrays equal", async () => {
    await assert(
      property(float64Array(), (value) => {
        expect(isDeepEqual(value, structuredClone(value))).toBe(true);
      }),
      { examples: [[new Float64Array([Number.NaN])]] },
    );
  });

  // ArrayBuffer has no enumerable keys and DataView no indexed elements, so
  // their bytes are never compared.
  it.fails("compares the bytes of buffers and data views", async () => {
    await assert(
      property(boolean(), (isView) => {
        const first = new Uint8Array([1]).buffer;
        const second = new Uint8Array([2]).buffer;
        expect(
          isView
            ? isDeepEqual(new DataView(first), new DataView(second))
            : isDeepEqual(first, second),
        ).toBe(false);
      }),
      { examples: [[true], [false]] },
    );
  });
});
