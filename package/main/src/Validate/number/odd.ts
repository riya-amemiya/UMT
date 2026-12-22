import type { ValidateReturnType } from "@/Validate/type";

export const odd = (message?: string): ValidateReturnType<number> => {
  return {
    type: "number",
    message,
    validate: (value) => Math.abs(value % 2) === 1,
  };
};
