import {
  assert,
  constantFrom,
  emailAddress,
  oneof,
  property,
  string,
} from "fast-check";

import { parseEmail, type ParseEmailLevel } from "@/Validate/parseEmail";
import { string as stringValidator } from "@/Validate/string";
import { validateEmail } from "@/Validate/string/validateEmail";

const levels: ParseEmailLevel[] = [
  "basic",
  "rfc822",
  "rfc2822",
  "rfc5321",
  "rfc5322",
];

const candidate = () =>
  oneof(
    emailAddress(),
    emailAddress().map((email) => `(comment)${email}`),
    emailAddress().map((email) => email.replace(/@.*/, "@localhost")),
    string(),
  );

describe("validateEmail properties", () => {
  it("accepts an address exactly when parseEmail does at the same level", async () => {
    await assert(
      property(
        candidate(),
        constantFrom(...levels),
        string(),
        (email, level, message) => {
          const rule = validateEmail(message, { level });
          expect(rule.validate(email)).toBe(
            parseEmail({ email, options: { level } }).valid,
          );
          expect(rule.message).toBe(message);
        },
      ),
    );
  });

  it("uses the basic level when no options are given", async () => {
    await assert(
      property(candidate(), (email) => {
        expect(validateEmail().validate(email)).toBe(
          validateEmail(undefined, { level: "basic" }).validate(email),
        );
      }),
    );
  });

  it("accepts any emailAddress() and reports the message once it is broken", async () => {
    await assert(
      property(
        emailAddress(),
        constantFrom(" ", "@", "(", "あ", "\n", '"'),
        string(),
        (email, character, message) => {
          const validator = stringValidator([validateEmail(message)]);
          expect(validator(email).message).toBe("");
          expect(validator(email).validate).toBe(true);
          expect(validator(`${character}${email}`)).toEqual({
            validate: false,
            message,
            type: "string",
          });
        },
      ),
    );
  });
});
