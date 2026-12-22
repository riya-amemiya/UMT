import {
  array,
  assert,
  constantFrom,
  dictionary,
  json,
  jsonValue,
  letrec,
  oneof,
  property,
  string,
} from "fast-check";

import { parseJson } from "@/Tool/parseJson";

const DANGEROUS_KEYS = ["__proto__", "constructor", "prototype"];

const { node: hostileArbitrary } = letrec<{ node: unknown }>((tie) => ({
  node: oneof(
    { maxDepth: 4 },
    jsonValue({ maxDepth: 0 }),
    array(tie("node"), { maxLength: 4 }),
    dictionary(
      oneof(constantFrom(...DANGEROUS_KEYS, "toString", "length"), string()),
      tie("node"),
      { maxKeys: 5 },
    ),
  ),
}));

const withoutDangerousKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => withoutDangerousKeys(item));
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !DANGEROUS_KEYS.includes(key))
      .map(([key, item]) => [key, withoutDangerousKeys(item)]),
  );
};

describe("parseJson properties", () => {
  it("equals JSON.parse with the dangerous keys removed at every depth", async () => {
    await assert(
      property(hostileArbitrary, (value) => {
        const text = JSON.stringify(value);
        const parsed = parseJson(text);
        expect(parsed).toEqual(withoutDangerousKeys(JSON.parse(text)));
        expect(JSON.stringify(parsed)).toBe(
          JSON.stringify(withoutDangerousKeys(value)),
        );
      }),
    );
  });

  it("never changes the prototype of a parsed object", async () => {
    await assert(
      property(
        jsonValue(),
        constantFrom(...DANGEROUS_KEYS),
        (value, dangerousKey) => {
          const parsed = parseJson<object>(
            `{"${dangerousKey}": ${JSON.stringify(value)}, "safe": 1}`,
          );
          expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
          expect(Object.getOwnPropertyNames(parsed)).toEqual(["safe"]);
        },
      ),
    );
  });

  it("throws a SyntaxError for text that is cut off or has trailing characters", async () => {
    await assert(
      property(
        json(),
        constantFrom("}", "]", ",", "x", '"'),
        (text, trailing) => {
          expect(() => parseJson(`[${text}`)).toThrow(SyntaxError);
          expect(() => parseJson(text + trailing)).toThrow(SyntaxError);
        },
      ),
    );
  });
});
