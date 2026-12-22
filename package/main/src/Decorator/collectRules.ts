import type { FieldMeta } from "@/Decorator/FieldMeta";
import { storage } from "@/Decorator/storage";

const collectInto = (
  merged: Map<PropertyKey, FieldMeta>,
  prototype: object | null,
): Map<PropertyKey, FieldMeta> => {
  if (prototype === null || prototype === Object.prototype) {
    return merged;
  }
  collectInto(merged, Object.getPrototypeOf(prototype));
  const fields = storage.get(prototype);
  if (fields) {
    for (const [key, meta] of fields) {
      merged.set(key, meta);
    }
  }
  return merged;
};

/**
Collects the field metadata for an instance by walking its prototype
chain. Rules declared on a subclass override rules with the same key on a
base class.
@param instance - The instance to inspect.
@returns A map of field keys to their merged metadata.
*/
export const collectRules = (instance: object): Map<PropertyKey, FieldMeta> =>
  collectInto(new Map(), Object.getPrototypeOf(instance));
