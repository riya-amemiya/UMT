import { assert, boolean, property } from "fast-check";

import { isBun } from "@/Validate/isBun";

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

describe("isBun properties", () => {
  it("is true exactly when the Bun global is defined", async () => {
    // The Bun runtime defines the global as non-configurable, so its absence
    // can only be simulated on other runtimes.
    const isFixed =
      Object.getOwnPropertyDescriptor(globalThis, "Bun")?.configurable ===
      false;
    await assert(
      property(boolean(), (hasBun) => {
        expect(
          isFixed
            ? isBun()
            : withGlobals({ Bun: hasBun ? {} : undefined }, isBun),
        ).toBe(isFixed || hasBun);
      }),
    );
  });
});
