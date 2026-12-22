import { assert, constantFrom, integer, property } from "fast-check";

import {
  HttpClientErrorStatus,
  HttpInformationalStatus,
  HttpRedirectionStatus,
  HttpServerErrorStatus,
  HttpStatus,
  HttpSuccessStatus,
} from "@/Consts/httpStatus";

describe("HttpStatus properties", () => {
  const classes: Record<string, number>[] = [
    HttpInformationalStatus,
    HttpSuccessStatus,
    HttpRedirectionStatus,
    HttpClientErrorStatus,
    HttpServerErrorStatus,
  ];

  it("lists each status only in the class of its first digit", async () => {
    await assert(
      property(
        constantFrom(...Object.entries(HttpStatus)),
        constantFrom(...classes.keys()),
        ([name, code], index) => {
          expect(classes[index][name]).toBe(
            Math.floor(code / 100) === index + 1 ? code : undefined,
          );
        },
      ),
    );
  });

  it("contains every status of every class", async () => {
    await assert(
      property(
        constantFrom(...classes.flatMap((codes) => Object.entries(codes))),
        ([name, code]) => {
          expect(Object.entries(HttpStatus)).toContainEqual([name, code]);
        },
      ),
    );
  });

  it("gives each code at most one name", async () => {
    await assert(
      property(integer({ min: 100, max: 599 }), (code) => {
        expect(
          Object.values(HttpStatus).filter((status) => status === code).length,
        ).toBeLessThanOrEqual(1);
      }),
    );
  });
});
