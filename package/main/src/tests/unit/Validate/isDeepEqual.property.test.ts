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
  nat,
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

// Few leaves and few keys make structurally equal pairs frequent.
const jsonTree = () =>
  letrec<{ node: unknown; leaf: unknown }>((tie) => ({
    leaf: constantFrom(...leaves),
    node: oneof(
      { maxDepth: 3 },
      tie("leaf"),
      array(tie("node"), { maxLength: 2 }),
      dictionary(
        constantFrom("a", "b", "toString", "constructor", "__proto__"),
        tie("node"),
        { maxKeys: 2, noNullPrototype: true },
      ),
    ),
  })).node;

const cloneableValue = () =>
  oneof(
    jsonTree(),
    double(),
    bigInt(),
    date(),
    stringMatching(/^[a-z]{1,5}$/).map((source) => new RegExp(source, "gi")),
    uint8Array(),
    float64Array(),
    uint8Array().map(({ buffer }) => buffer),
    uint8Array().map(({ buffer }) => new DataView(buffer)),
    set(double()),
    set(jsonTree()),
    map(string(), jsonTree()),
    array(date()),
    string().map((message) => new RangeError(message)),
    oneof(double(), boolean(), bigInt()).map((value) => new Object(value)),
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

  it("compares symbol keys like string keys", async () => {
    const key = Symbol("key");
    await assert(
      property(jsonTree(), jsonTree(), (first, second) => {
        const isEqual = isDeepEqual({ key: first }, { key: second });
        expect(isDeepEqual({ [key]: first }, { [key]: second })).toBe(isEqual);
        expect(isDeepEqual({ [key]: first }, { key: first })).toBe(false);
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
        dictionary(string(), jsonTree(), { noNullPrototype: true }),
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

  it("checks an object again when it is referenced twice", async () => {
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

  it("compares objects in unordered arrays, sets and maps as multisets", async () => {
    const values = array(nat(2), { maxLength: 4 });
    await assert(
      property(values, values, (first, second) => {
        const isSameMultiset =
          first.toSorted().join("") === second.toSorted().join("");
        const wrap = (items: number[]) => items.map((item) => ({ a: [item] }));
        expect(
          isDeepEqual(wrap(first), wrap(second), { strictOrder: false }),
        ).toBe(isSameMultiset);
        expect(isDeepEqual(new Set(wrap(first)), new Set(wrap(second)))).toBe(
          isSameMultiset,
        );
        expect(
          isDeepEqual(
            new Map(wrap(first).map((key) => [key, key.a])),
            new Map(wrap(second).map((key) => [key, key.a])),
          ),
        ).toBe(isSameMultiset);
      }),
      {
        examples: [
          [
            [1, 2],
            [0, 0],
          ],
          [
            [1, 1],
            [1, 2],
          ],
          [
            [1, 2],
            [1, 1],
          ],
        ],
      },
    );
  });

  it("compares values under equal object keys of maps in any pairing", async () => {
    const values = array(nat(2), { maxLength: 4 });
    await assert(
      property(values, values, (first, second) => {
        const toMap = (items: number[]) =>
          new Map(items.map((item) => [{ key: 1 }, item]));
        expect(isDeepEqual(toMap(first), toMap(second))).toBe(
          first.toSorted().join("") === second.toSorted().join(""),
        );
      }),
    );
  });

  // Every node links to all nodes, so following each path through the links
  // would take a number of steps that grows with the factorial of the size.
  it("compares densely linked cyclic graphs", async () => {
    await assert(
      property(
        integer({ min: 2, max: 30 }),
        integer({ min: 2, max: 30 }),
        nat(),
        (firstSize, secondSize, seed) => {
          const makeGraph = (values: number[]) => {
            const nodes = values.map((value) => ({
              value,
              links: [] as unknown[],
            }));
            for (const node of nodes) {
              node.links = nodes;
            }
            return nodes[0];
          };
          const zeros: number[] = Array.from({ length: firstSize }, () => 0);
          expect(
            isDeepEqual(
              makeGraph(zeros),
              makeGraph(Array.from({ length: secondSize }, () => 0)),
            ),
          ).toBe(firstSize === secondSize);
          expect(
            isDeepEqual(
              makeGraph(zeros),
              makeGraph(zeros.with(seed % firstSize, 1)),
            ),
          ).toBe(false);
        },
      ),
    );
  });

  it("compares a value nested in itself by reference in linear time", async () => {
    await assert(
      property(integer(), integer(), (first, second) => {
        const doubleUp = (leaf: number) => {
          let nested: unknown = [leaf];
          for (let depth = 0; depth < 60; depth++) {
            nested = [nested, nested];
          }
          return nested;
        };
        expect(isDeepEqual(doubleUp(first), doubleUp(second))).toBe(
          first === second,
        );
      }),
      { examples: [[1, 1]] },
    );
  });

  it("finds clones equal that have a constructor key", async () => {
    await assert(
      property(jsonTree(), (value) => {
        const object = Object.fromEntries([["constructor", value]]);
        expect(isDeepEqual(object, structuredClone(object))).toBe(true);
      }),
      { examples: [[{}]] },
    );
  });

  it("does not find an own __proto__ key in an ordinary object", async () => {
    await assert(
      property(integer(), (value) => {
        expect(
          isDeepEqual(Object.fromEntries([["__proto__", {}]]), { b: value }),
        ).toBe(false);
      }),
      { examples: [[1]] },
    );
  });

  it("compares float arrays with Object.is", async () => {
    await assert(
      property(float64Array(), (value) => {
        expect(isDeepEqual(value, structuredClone(value))).toBe(true);
        expect(
          isDeepEqual(
            new Float64Array([...value, 0]),
            new Float64Array([...value, -0]),
          ),
        ).toBe(false);
      }),
      { examples: [[new Float64Array([Number.NaN])]] },
    );
  });

  it("compares the bytes of buffers and data views", async () => {
    const bytes = array(nat(2), { maxLength: 3 });
    await assert(
      property(bytes, bytes, nat(2), (first, second, offset) => {
        const isEqual = first.join("") === second.join("");
        const shared = [first, second].map((values) => {
          const buffer = new SharedArrayBuffer(values.length);
          new Uint8Array(buffer).set(values);
          return buffer;
        });
        expect(
          isDeepEqual(
            new Uint8Array(first).buffer,
            new Uint8Array(second).buffer,
          ),
        ).toBe(isEqual);
        expect(isDeepEqual(shared[0], shared[1])).toBe(isEqual);
        expect(
          isDeepEqual(
            new DataView(new Uint8Array(first).buffer),
            new DataView(
              new Uint8Array([...new Uint8Array(offset), ...second, 9]).buffer,
              offset,
              second.length,
            ),
          ),
        ).toBe(isEqual);
      }),
      {
        examples: [
          [[1], [2], 0],
          [[1], [1], 1],
          [[], [], 0],
          [[1], [1, 0], 0],
        ],
      },
    );
  });
});
