import {
  attachStandard,
  type StandardSchemaV1,
} from "@/Validate/standardSchema";

export interface NullReturn {
  validate: boolean;
  message: string;
  type: "null";
}

/**
Nullable validator augmented with a reference to the wrapped validator,
used by `required()` to reach optional layers below the nullable one
@template T - The type of value the wrapped validator expects
@template R - The return type of the wrapped validator (preserved so the inner type tag flows through)
*/
export type NullableValidator<
  T,
  R extends { type: unknown; message: string; validate: boolean },
> = ((value: T | null) => R | NullReturn) & {
  inner: (value: T) => R;
  isNullable: true;
};

/**
Wraps a validator to accept null values
@template T - The type of value the wrapped validator expects
@template R - The return type of the wrapped validator (preserved so the inner type tag flows through)
@param {Function} validator - Validator function to make nullable
@returns {NullableValidator<T, R>} - Validator that passes for null or delegates to the wrapped validator
*/
export const nullable = <
  T,
  R extends { type: unknown; message: string; validate: boolean },
>(
  validator: (value: T) => R,
): NullableValidator<T, R> & StandardSchemaV1<T | null, T | null> => {
  const nullableValidator = ((value: T | null): R | NullReturn => {
    if (value === null) {
      return {
        validate: true,
        message: "",
        type: "null",
      };
    }
    return validator(value);
  }) as NullableValidator<T, R>;

  nullableValidator.inner = validator;
  nullableValidator.isNullable = true;

  return attachStandard<T | null, T | null, typeof nullableValidator>(
    nullableValidator,
  );
};
