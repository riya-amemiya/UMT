import {
  anything,
  array,
  assert,
  boolean,
  double,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { IsNumber } from "@/Decorator/IsNumber";
import { IsString } from "@/Decorator/IsString";
import { Validatable } from "@/Decorator/Validatable";
import { validateInstance } from "@/Decorator/validateInstance";

const value = oneof(stringArbitrary(), double(), anything());

describe("Validatable properties", () => {
  it("throws all failure messages exactly when validateInstance reports issues", async () => {
    await assert(
      property(value, value, (name, price) => {
        class Plain {
          @IsString name: unknown = name;
          @IsNumber price: unknown = price;
        }
        const Checked = Validatable(Plain);
        const result = validateInstance(new Plain());
        if (result.type === "success") {
          expect(new Checked()).toEqual(new Plain());
        } else {
          expect(() => new Checked()).toThrow(
            new Error(result.error.map((issue) => issue.message).join("; ")),
          );
        }
      }),
    );
  });

  it("forwards the constructor arguments and keeps the class identity", async () => {
    await assert(
      property(array(anything()), (values) => {
        class Collection {
          static readonly kind = "collection";
          @IsNumber size: number;
          items: unknown[];

          constructor(...items: unknown[]) {
            this.items = items;
            this.size = items.length;
          }
        }
        const Checked = Validatable(Collection);
        const instance = new Checked(...values);
        expect(instance).toBeInstanceOf(Collection);
        expect(instance.items).toEqual(values);
        expect(instance.size).toBe(values.length);
        expect(Checked.kind).toBe("collection");
      }),
    );
  });

  it("validates values that the constructor assigns after the field initializers", async () => {
    await assert(
      property(boolean(), stringArbitrary(), double(), (valid, text, other) => {
        @Validatable
        class Box {
          @IsString field: unknown = valid ? other : text;

          constructor() {
            this.field = valid ? text : other;
          }
        }
        if (valid) {
          expect(new Box().field).toBe(text);
        } else {
          expect(() => new Box()).toThrow("field must be a string");
        }
      }),
    );
  });

  it("checks inherited rules when the most derived class is decorated", async () => {
    await assert(
      property(value, value, (name, price) => {
        class Base {
          @IsString name: unknown = name;
        }
        @Validatable
        class Derived extends Base {
          @IsNumber price: unknown = price;
        }
        const messages = [
          ...(typeof name === "string" ? [] : ["name must be a string"]),
          ...(Number.isFinite(price) ? [] : ["price must be a number"]),
        ];
        if (messages.length === 0) {
          expect(new Derived()).toBeInstanceOf(Base);
        } else {
          expect(() => new Derived()).toThrow(new Error(messages.join("; ")));
        }
      }),
    );
  });
});
