import { assert, boolean, property } from "fast-check";

import { isNode } from "@/Validate/isNode";
import { isNodeWebkit } from "@/Validate/isNodeWebkit";

const withGlobals = <T>(globals: Record<string, unknown>, run: () => T): T => {
  const originals = Object.keys(globals).map(
    (name) =>
      [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  );
  try {
    for (const [name, value] of Object.entries(globals)) {
      Object.defineProperty(globalThis, name, { configurable: true, value });
    }
    return run();
  } finally {
    for (const [name, descriptor] of originals) {
      if (descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
      } else {
        Reflect.deleteProperty(globalThis, name);
      }
    }
  }
};

describe("isNodeWebkit properties", () => {
  it("needs window, document and process at the same time", async () => {
    // Whether `require` exists depends on the module loader of the test runner
    // and cannot be stubbed, so the unstubbed answer is the reference.
    const isNodeHere = isNode();
    await assert(
      property(
        boolean(),
        boolean(),
        boolean(),
        (hasWindow, hasDocument, hasProcess) => {
          expect(
            withGlobals(
              {
                window: hasWindow ? {} : undefined,
                document: hasDocument ? {} : undefined,
                process: hasProcess ? {} : undefined,
              },
              isNodeWebkit,
            ),
          ).toBe(hasWindow && hasDocument && hasProcess && isNodeHere);
        },
      ),
    );
  });
});
