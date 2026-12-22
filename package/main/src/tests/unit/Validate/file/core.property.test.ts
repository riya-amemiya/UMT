import { anything, assert, property, string, uint8Array } from "fast-check";

import { file } from "@/Validate/file";

describe("file properties", () => {
  it("accepts every File and Blob whatever its name and content", async () => {
    await assert(
      property(uint8Array(), string(), (content, name) => {
        const parts = [new Uint8Array(content)];
        expect(file("not a file")(new File(parts, name))).toMatchObject({
          validate: true,
          message: "",
        });
        expect(file()(new Blob(parts) as File).validate).toBe(true);
      }),
    );
  });

  it("rejects raw contents and any other value with the message", async () => {
    await assert(
      property(
        anything({ withDate: true, withMap: true, withSet: true }),
        uint8Array(),
        string(),
        (value, content, message) => {
          for (const candidate of [value, content, content.buffer]) {
            const result = file(message)(candidate as never);
            expect(result.validate).toBe(false);
            expect(result.message).toBe(message);
          }
        },
      ),
    );
  });
});
