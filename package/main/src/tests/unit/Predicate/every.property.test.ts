import { array, assert, boolean, integer, property } from "fast-check";

import { every } from "@/Predicate/every";
import { not } from "@/Predicate/not";
import { some } from "@/Predicate/some";

const predicates = array(boolean(), { maxLength: 6 });

describe("every properties", () => {
  it("is true exactly when no predicate returns false", async () => {
    await assert(
      property(predicates, (results) => {
        expect(every(...results.map((result) => () => result))()).toBe(
          !results.includes(false),
        );
      }),
    );
  });

  it("calls the predicates in order up to the first false one", async () => {
    await assert(
      property(predicates, (results) => {
        const called: number[] = [];
        every(
          ...results.map((result, index) => () => {
            called.push(index);
            return result;
          }),
        )();
        const firstFailure = results.indexOf(false);
        expect(called).toEqual(
          [...results.keys()].slice(
            0,
            firstFailure === -1 ? results.length : firstFailure + 1,
          ),
        );
      }),
    );
  });

  it("is the negation of some over the negated predicates", async () => {
    await assert(
      property(array(integer()), integer(), (limits, value) => {
        const checks = limits.map((limit) => (input: number) => input >= limit);
        expect(not(every(...checks))(value)).toBe(
          some(...checks.map((check) => not(check)))(value),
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
          const spies = Array.from({ length: count }, () => vi.fn(() => true));
          every<number[]>(...spies)(...values);
          for (const spy of spies) {
            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy).toHaveBeenCalledWith(...values);
          }
        },
      ),
    );
  });
});
