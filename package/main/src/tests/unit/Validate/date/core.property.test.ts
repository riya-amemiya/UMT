import {
  anything,
  assert,
  date as dateArbitrary,
  oneof,
  property,
  string,
} from "fast-check";

import { date } from "@/Validate/date";

describe("date properties", () => {
  it("accepts every valid Date and hands it back as the type", async () => {
    await assert(
      property(dateArbitrary({ noInvalidDate: true }), (value) => {
        const result = date("not a date")(value);
        expect(result.validate).toBe(true);
        expect(result.message).toBe("");
        expect(result.type).toBe(value);
      }),
    );
  });

  it("agrees with toISOString on which dates are valid", async () => {
    await assert(
      property(dateArbitrary(), (value) => {
        let isPrintable = true;
        try {
          value.toISOString();
        } catch {
          isPrintable = false;
        }
        expect(date()(value).validate).toBe(isPrintable);
      }),
      { examples: [[new Date(Number.NaN)]] },
    );
  });

  it("rejects timestamps, date strings and other values with the message", async () => {
    await assert(
      property(
        oneof(
          anything(),
          dateArbitrary({ noInvalidDate: true }).map((value) =>
            value.getTime(),
          ),
          dateArbitrary({ noInvalidDate: true }).map((value) =>
            value.toISOString(),
          ),
        ),
        string(),
        (value, message) => {
          const result = date(message)(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
