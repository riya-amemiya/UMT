import {
  anything,
  array,
  assert,
  constantFrom,
  date,
  dictionary,
  integer,
  map,
  oneof,
  property,
  set,
  string,
} from "fast-check";

import { instanceOf } from "@/Validate/instanceof";

class Animal {
  constructor(public readonly name: string) {}
}

class Dog extends Animal {}

const targets: (new () => object)[] = [Array, Date, Map, Set];

describe("instanceOf properties", () => {
  it("accepts instances of the class and of its subclasses only", async () => {
    await assert(
      property(string(), string(), (name, message) => {
        const animal = new Animal(name);
        const dog = new Dog(name);
        expect(instanceOf(Animal, message)(animal)).toMatchObject({
          validate: true,
          message: "",
        });
        expect(instanceOf(Animal, message)(dog).validate).toBe(true);
        expect(instanceOf(Dog, message)(animal)).toMatchObject({
          validate: false,
          message,
        });
      }),
    );
  });

  it("matches the built-in class that produced the value", async () => {
    await assert(
      property(
        oneof(
          array(integer()).map((value) => ({ value, origin: Array })),
          date().map((value) => ({ value, origin: Date })),
          map(string(), integer()).map((value) => ({ value, origin: Map })),
          set(integer()).map((value) => ({ value, origin: Set })),
        ),
        constantFrom(...targets),
        ({ value, origin }, target) => {
          const result = instanceOf<unknown>(target)(value);
          expect(result.validate).toBe(target === origin);
          expect(result.type).toBe(value);
        },
      ),
    );
  });

  it("rejects structural copies and primitives", async () => {
    await assert(
      property(
        oneof(anything(), dictionary(string(), anything())),
        string(),
        (value, message) => {
          const result = instanceOf(Animal, message)(value as never);
          expect(result.validate).toBe(false);
          expect(result.message).toBe(message);
        },
      ),
    );
  });
});
