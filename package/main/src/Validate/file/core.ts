/**
File validation core module
Provides validation for File / Blob instances
*/

import {
  attachStandard,
  type StandardSchemaV1,
} from "@/Validate/standardSchema";
import type { ValidateCoreReturnType } from "@/Validate/type";

/**
Creates a validator that checks whether a value is a `File` or any other
`Blob`. Every value is rejected in runtimes without `Blob`.
@param {string} [message] - Custom error message for type validation
@returns {Function} - Validator function for File / Blob instances
*/
export const file = (
  message = "",
): ((value: File) => ValidateCoreReturnType<File>) &
  StandardSchemaV1<File, File> => {
  const validator = (value: File): ValidateCoreReturnType<File> => {
    // File extends Blob, so this covers both.
    if (typeof Blob === "undefined" || !(value instanceof Blob)) {
      return {
        validate: false,
        message,
        type: value,
      };
    }
    return {
      validate: true,
      message: "",
      type: value,
    };
  };
  return attachStandard<File, File, typeof validator>(validator);
};
