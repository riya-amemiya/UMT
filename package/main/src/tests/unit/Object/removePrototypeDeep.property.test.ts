import {
  array,
  assert,
  constantFrom,
  date as dateArbitrary,
  dictionary,
  jsonValue,
  letrec,
  map as mapArbitrary,
  oneof,
  property,
  string,
} from "fast-check";

import { removePrototypeDeep } from "@/Object/removePrototypeDeep";

const dangerous = ["__proto__", "constructor", "prototype"];
const { payload } = letrec<{
  node: unknown;
  payload: Record<string, unknown>;
}>((tie) => ({
  node: oneof(
    { maxDepth: 4 },
    jsonValue({ maxDepth: 1 }),
    array(tie("node"), { maxLength: 3 }),
    tie("payload"),
  ),
  payload: dictionary(
    oneof(constantFrom(...dangerous, "a", "b"), string()),
    tie("node"),
    { maxKeys: 4 },
  ),
}));

const containers = (value: unknown): object[] =>
  value !== null && typeof value === "object"
    ? [
        value,
        ...Object.values(value).flatMap((child: unknown) => containers(child)),
      ]
    : [];

describe("removePrototypeDeep properties", () => {
  it("drops the dangerous keys at every depth like a JSON reviver", async () => {
    await assert(
      property(payload, (object) => {
        expect(JSON.stringify(removePrototypeDeep(object))).toBe(
          JSON.stringify(
            JSON.parse(JSON.stringify(object), (key, value: unknown) =>
              dangerous.includes(key) ? undefined : value,
            ),
          ),
        );
      }),
    );
  });

  it("gives no nested object a prototype and shares no container with the input", async () => {
    await assert(
      property(payload, (object) => {
        const originals = new Set(containers(object));
        for (const container of containers(removePrototypeDeep(object))) {
          expect(originals.has(container)).toBe(false);
          expect(Object.getPrototypeOf(container)).toBe(
            Array.isArray(container) ? Array.prototype : null,
          );
        }
      }),
    );
  });

  it("is idempotent and does not change the input", async () => {
    await assert(
      property(payload, (object) => {
        const before = JSON.stringify(object);
        const once = removePrototypeDeep(object);
        expect(JSON.stringify(removePrototypeDeep(once))).toBe(
          JSON.stringify(once),
        );
        expect(JSON.stringify(object)).toBe(before);
      }),
    );
  });

  it("passes instances of other classes through by reference", async () => {
    await assert(
      property(
        oneof(dateArbitrary(), mapArbitrary(string(), jsonValue())),
        (instance) => {
          const result = removePrototypeDeep({
            list: [instance],
            nested: { instance },
          });
          expect(result.list[0]).toBe(instance);
          expect(result.nested.instance).toBe(instance);
        },
      ),
    );
  });
});
