import { array, assert, boolean, integer, property } from "fast-check";

import { every } from "@/Predicate/every";
import { not } from "@/Predicate/not";
import { some } from "@/Predicate/some";

const predicates = array(boolean(), { maxLength: 6 });

describe("some properties", () => {
  it("is true exactly when a predicate returns true", async () => {
    await assert(
      property(predicates, (results) => {
        expect(some(...results.map((result) => () => result))()).toBe(
          results.includes(true),
        );
      }),
    );
  });

  it("calls the predicates in order up to the first true one", async () => {
    await assert(
      property(predicates, (results) => {
        const called: number[] = [];
        some(
          ...results.map((result, index) => () => {
            called.push(index);
            return result;
          }),
        )();
        const firstSuccess = results.indexOf(true);
        expect(called).toEqual(
          [...results.keys()].slice(
            0,
            firstSuccess === -1 ? results.length : firstSuccess + 1,
          ),
        );
      }),
    );
  });

  it("is the negation of every over the negated predicates", async () => {
    await assert(
      property(array(integer()), integer(), (limits, value) => {
        const checks = limits.map((limit) => (input: number) => input >= limit);
        expect(not(some(...checks))(value)).toBe(
          every(...checks.map((check) => not(check)))(value),
        );
      }),
    );
  });

  it("passes every argument to every predicate", async () => {
    await assert(
      property(
        array(integer()),
        integer({ min: 1, max: 4 }),
        (values, count) => {
          const spies = Array.from({ length: count }, () => vi.fn(() => false));
          some<number[]>(...spies)(...values);
          for (const spy of spies) {
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith(...values);
          }
        },
      ),
    );
  });
});
