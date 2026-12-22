/**
Object validation - required
Returns a new object validator where every key is unwrapped from all of its
`optional()` layers, mirroring `Required<T>` at the type level so consumers
see all properties as required again.
*/

import {
  type InferObject,
  object,
  type ObjectShape,
  type ObjectValidator,
  type StandardSchemaV1,
} from "./core";
import { nullable, type NullableValidator } from "./nullable";
import type { OptionalValidator, UndefinedReturn } from "./optional";

/**
Return type of a wrapped validator without the result that `optional()` adds.
A return type that would vanish altogether, such as one whose tag is `any`,
is kept.
*/
export type WithoutUndefinedReturn<R> = [Exclude<R, UndefinedReturn>] extends [
  never,
]
  ? R
  : Exclude<R, UndefinedReturn>;

/**
Input of a wrapped validator without the `undefined` that `optional()` adds
*/
export type WithoutUndefinedInput<T, R> = UndefinedReturn extends R
  ? Exclude<T, undefined>
  : T;

export type UnwrapOptional<V> =
  V extends OptionalValidator<infer Inner, infer R>
    ? (value: WithoutUndefinedInput<Inner, R>) => WithoutUndefinedReturn<R>
    : V extends NullableValidator<infer Inner, infer R>
      ? UndefinedReturn extends R
        ? NullableValidator<
            WithoutUndefinedInput<Inner, R>,
            WithoutUndefinedReturn<R>
          >
        : V
      : V;

export type RequiredShape<T extends ObjectShape> = {
  [K in keyof T]: UnwrapOptional<T[K]> extends ObjectShape[string]
    ? UnwrapOptional<T[K]>
    : T[K];
};

const unwrapOptional = (
  validator: ObjectShape[string],
): ObjectShape[string] => {
  const { inner, isNullable, isOptional } = validator as unknown as {
    inner?: ObjectShape[string];
    isNullable?: boolean;
    isOptional?: boolean;
  };
  if (typeof inner !== "function") {
    return validator;
  }
  if (isOptional === true) {
    return unwrapOptional(inner);
  }
  if (isNullable === true) {
    const unwrapped = unwrapOptional(inner);
    return unwrapped === inner ? validator : nullable(unwrapped);
  }
  return validator;
};

/**
Strips all `optional()` wrappers from every property validator of
`validator`, also those below a `nullable()`. Validators that are not wrapped
in `optional()` are kept as-is.
@template T - Original object shape
@param {ObjectValidator<T>} validator - Source object validator
@param {string} [message] - Custom error message for the new validator
@returns {ObjectValidator<RequiredShape<T>>} - New validator where every optional layer is removed
*/
export const required = <T extends ObjectShape>(
  validator: ObjectValidator<T>,
  message?: string,
): ObjectValidator<RequiredShape<T>> &
  StandardSchemaV1<
    InferObject<RequiredShape<T>>,
    InferObject<RequiredShape<T>>
  > => {
  const nextShape: ObjectShape = Object.fromEntries(
    Object.entries(validator.shape).map(([key, current]) => [
      key,
      unwrapOptional(current),
    ]),
  );
  return object(nextShape, message) as unknown as ObjectValidator<
    RequiredShape<T>
  > &
    StandardSchemaV1<
      InferObject<RequiredShape<T>>,
      InferObject<RequiredShape<T>>
    >;
};
