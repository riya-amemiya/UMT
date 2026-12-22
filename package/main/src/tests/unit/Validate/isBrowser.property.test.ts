import { assert, boolean, property } from "fast-check";

import { isBrowser } from "@/Validate/isBrowser";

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

describe("isBrowser properties", () => {
  it("is true exactly when both window and document are defined", async () => {
    await assert(
      property(boolean(), boolean(), (hasWindow, hasDocument) => {
        expect(
          withGlobals(
            {
              window: hasWindow ? {} : undefined,
              document: hasDocument ? {} : undefined,
            },
            isBrowser,
          ),
        ).toBe(hasWindow && hasDocument);
      }),
    );
  });
});
