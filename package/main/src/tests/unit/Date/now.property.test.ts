import { assert, date as dateArbitrary, nat, property } from "fast-check";

import type { HoursTypeInt } from "$/clock/hoursTypeInt";
import { OneHourMs } from "@/Consts/clock";
import { now } from "@/Date/now";

describe("now properties", () => {
  const clocks = dateArbitrary({
    min: new Date("0001-01-02T00:00:00Z"),
    max: new Date("9999-12-30T00:00:00Z"),
    noInvalidDate: true,
  });
  const offsets = nat(23).map((hours) => hours as HoursTypeInt);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shifts the current instant by the offset", async () => {
    await assert(
      property(clocks, offsets, (clock, offset) => {
        vi.spyOn(Date, "now").mockReturnValue(clock.getTime());
        expect(now(offset).getTime() - clock.getTime()).toBe(
          offset * OneHourMs,
        );
      }),
    );
  });

  it("carries the wall clock of the offset in its UTC fields", async () => {
    await assert(
      property(clocks, offsets, (clock, offset) => {
        vi.spyOn(Date, "now").mockReturnValue(clock.getTime());
        const sign = `+${String(offset).padStart(2, "0")}:00`;
        expect(new Date(now(offset).toISOString().replace("Z", sign))).toEqual(
          clock,
        );
      }),
    );
  });

  it("uses UTC+9 by default", async () => {
    await assert(
      property(clocks, (clock) => {
        vi.spyOn(Date, "now").mockReturnValue(clock.getTime());
        expect(now()).toEqual(now(9));
      }),
    );
  });
});
