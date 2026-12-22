import { anything, array, assert, boolean, property, record } from "fast-check";

import { defer } from "@/Async/defer";

describe("defer properties", () => {
  it("settles with the first resolve or reject and ignores the later ones", async () => {
    await assert(
      property(
        array(record({ rejects: boolean(), value: anything() }), {
          minLength: 1,
        }),
        async (settlements) => {
          const deferred = defer<unknown>();
          for (const { rejects, value } of settlements) {
            if (rejects) {
              deferred.reject(value);
            } else {
              deferred.resolve(value);
            }
          }
          const [result] = await Promise.allSettled([deferred.promise]);
          const [{ rejects, value }] = settlements;
          expect(result.status).toBe(rejects ? "rejected" : "fulfilled");
          expect(
            result.status === "rejected" ? result.reason : result.value,
          ).toBe(value);
        },
      ),
    );
  });

  it("adopts the state of a promise it is resolved with", async () => {
    await assert(
      property(boolean(), anything(), async (rejects, value) => {
        const inner = defer<unknown>();
        const outer = defer<unknown>();
        outer.resolve(inner.promise);
        if (rejects) {
          inner.reject(value);
        } else {
          inner.resolve(value);
        }
        await expect(Promise.allSettled([outer.promise])).resolves.toEqual(
          await Promise.allSettled([inner.promise]),
        );
      }),
    );
  });
});
