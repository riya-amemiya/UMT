import { boolean } from "@/Validate/boolean";
import { number } from "@/Validate/number";
import { object } from "@/Validate/object/core";
import { intersection } from "@/Validate/object/intersection";
import { nullable } from "@/Validate/object/nullable";
import { optional } from "@/Validate/object/optional";
import { partial } from "@/Validate/object/partial";
import { required } from "@/Validate/object/required";
import { union } from "@/Validate/object/union";
import { string } from "@/Validate/string";
import type { SchemaToInterface } from "@/Validate/type";

describe("required", () => {
  const baseValidator = object({
    name: optional(string()),
    age: optional(number()),
    active: optional(boolean()),
  });

  it("requires all keys when applied to a fully optional shape", () => {
    const validator = required(baseValidator);
    const valid: ReturnType<typeof validator>["type"] = {
      name: "John",
      age: 30,
      active: true,
    };
    expect(validator(valid).validate).toBe(true);
  });

  it("rejects when any required property is missing", () => {
    const validator = required(baseValidator);
    // @ts-expect-error missing age and active
    expect(validator({ name: "John" }).validate).toBe(false);
  });

  it("undoes a partial() wrapper", () => {
    const original = object({
      name: string(),
      age: number(),
    });
    const validator = required(partial(original));
    const valid: ReturnType<typeof validator>["type"] = {
      name: "John",
      age: 30,
    };
    expect(validator(valid).validate).toBe(true);
    // @ts-expect-error missing age
    expect(validator({ name: "John" }).validate).toBe(false);
  });

  it("keeps non-optional properties unchanged", () => {
    const mixed = object({
      name: string(),
      age: optional(number()),
    });
    const validator = required(mixed);
    const valid: ReturnType<typeof validator>["type"] = {
      name: "John",
      age: 30,
    };
    expect(validator(valid).validate).toBe(true);
    // @ts-expect-error missing age
    expect(validator({ name: "John" }).validate).toBe(false);
  });

  it("composes with union", () => {
    const validator = union(required(baseValidator), string());
    expect(validator("hello").validate).toBe(true);
    expect(validator({ name: "John", age: 30, active: true }).validate).toBe(
      true,
    );
  });

  it("composes with intersection", () => {
    const validator = intersection(
      required(baseValidator),
      object({ id: number() }),
    );
    expect(
      validator({ name: "John", age: 30, active: true, id: 1 }).validate,
    ).toBe(true);
  });

  it("composes with nullable and optional", () => {
    const nullableReq = nullable(required(baseValidator));
    expect(nullableReq(null).validate).toBe(true);
    expect(nullableReq({ name: "John", age: 30, active: true }).validate).toBe(
      true,
    );

    const optionalReq = optional(required(baseValidator));
    expect(optionalReq(undefined).validate).toBe(true);
    expect(optionalReq({ name: "John", age: 30, active: true }).validate).toBe(
      true,
    );
  });

  it("infers Required<T> via SchemaToInterface", () => {
    const validator = required(baseValidator);
    type Schema = SchemaToInterface<typeof validator>;
    const value: Schema = { name: "John", age: 30, active: true };
    expect(validator(value).validate).toBe(true);
    // @ts-expect-error missing age and active
    const wrong: Schema = { name: "John" };
    expect(wrong.name).toBe("John");
  });

  it("removes every optional layer", () => {
    const validator = required(
      object({ a: optional(optional(optional(string()))) }),
    );
    // @ts-expect-error missing a
    expect(validator({}).validate).toBe(false);
    // @ts-expect-error a must be a string
    expect(validator({ a: undefined }).validate).toBe(false);
    expect(validator({ a: "x" }).validate).toBe(true);
  });

  it("undoes repeated partial() wrappers", () => {
    const validator = required(
      partial(partial(object({ a: optional(optional(string())) }))),
    );
    // @ts-expect-error missing a
    expect(validator({}).validate).toBe(false);
    expect(validator({ a: "x" }).validate).toBe(true);
  });

  it("removes optional layers above and below nullable()", () => {
    const shape = {
      above: optional(nullable(string())),
      below: nullable(optional(string())),
      both: optional(nullable(optional(nullable(optional(string()))))),
    };
    const validator = required(partial(object(shape)));
    const nulls: SchemaToInterface<typeof validator> = {
      above: null,
      below: null,
      both: null,
    };
    expect(validator(nulls).validate).toBe(true);
    expect(validator({ above: "x", below: "x", both: "x" }).validate).toBe(
      true,
    );
    // @ts-expect-error missing above
    expect(validator({ below: null, both: null }).validate).toBe(false);
    // @ts-expect-error missing below
    expect(validator({ above: null, both: null }).validate).toBe(false);
    // @ts-expect-error missing both
    expect(validator({ above: null, below: null }).validate).toBe(false);
  });

  it("leaves the source validator unchanged", () => {
    const source = object({ a: nullable(optional(string())) });
    required(source);
    expect(source({}).validate).toBe(true);
  });

  it("keeps validators without an optional layer", () => {
    const shape = { a: string(), b: nullable(string()) };
    const validator = required(object(shape));
    expect(validator.shape.a).toBe(shape.a);
    expect(validator.shape.b).toBe(shape.b);
  });

  it("keeps validators that only carry one of the wrapper properties", () => {
    const inner = Object.assign(string(), { inner: optional(number()) });
    const isOptional = Object.assign(string(), { isOptional: true });
    const isNullable = Object.assign(string(), { isNullable: true });
    const validator = required(object({ inner, isOptional, isNullable }));
    expect(
      validator({ inner: "x", isOptional: "x", isNullable: "x" }).validate,
    ).toBe(true);
  });
});
