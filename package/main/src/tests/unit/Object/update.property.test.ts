import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  func,
  integer,
  letrec,
  oneof,
  property,
  string,
} from "fast-check";

import { get } from "@/Object/get";
import { update } from "@/Object/update";

// The current value is read like get, which also finds the members of Object.prototype.
const segment = oneof(
  constantFrom("a", "b", "c"),
  string().filter((key) => !(key in {})),
);
const path = array(segment, { minLength: 1, maxLength: 4 });
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    segment,
    oneof({ maxDepth: 3 }, integer(), constantFrom(null), tie("tree")),
    // func() tells null-prototype objects apart, and structuredClone does not keep them.
    { maxKeys: 5, noNullPrototype: true },
  ),
}));

describe("update properties", () => {
  it("passes the current value to the updater once and stores its result", async () => {
    await assert(
      property(tree, path, anything(), (object, target, next) => {
        const current = get(object, target);
        const received: unknown[] = [];
        const result = update(object, target, (value) => {
          received.push(value);
          return next;
        });
        expect(result).toBe(object);
        expect(received).toHaveLength(1);
        expect(received[0]).toBe(current);
        expect(get(object, target)).toBe(next);
      }),
    );
  });

  it("applies two updates like one update with the composed updater", async () => {
    await assert(
      property(
        tree,
        path,
        func<[unknown], number>(integer()),
        func<[unknown], number>(integer()),
        (object, target, first, second) => {
          const twice = structuredClone(object);
          update(update(twice, target, first), target, second);
          update(object, target, (value) => second(first(value)));
          expect(JSON.stringify(twice)).toBe(JSON.stringify(object));
        },
      ),
    );
  });

  it("changes nothing when the updater returns an existing value", async () => {
    await assert(
      property(tree, path, integer(), (object, target, value) => {
        update(object, target, () => value);
        const before = JSON.stringify(object);
        update(object, target, (current) => current);
        expect(JSON.stringify(object)).toBe(before);
      }),
    );
  });

  it("does nothing for an empty path", async () => {
    await assert(
      property(tree, (object) => {
        const before = JSON.stringify(object);
        const updater = vi.fn();
        expect(update(object, [], updater)).toBe(object);
        expect(updater).not.toHaveBeenCalled();
        expect(JSON.stringify(object)).toBe(before);
      }),
    );
  });
});
