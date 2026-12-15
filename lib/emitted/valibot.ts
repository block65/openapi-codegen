import type { JsonValue } from "type-fest";
import * as v from "valibot";

export const jsonValueSchema: v.GenericSchema<JsonValue> = v.lazy(() =>
	v.union([
		v.string(),
		v.number(),
		v.boolean(),
		v.null(),
		v.record(v.string(), jsonValueSchema),
		v.array(jsonValueSchema),
	]),
);

// An `x-typescript-hint` is a type only, so its `v.custom` check passes every value
export function alwaysTruePlaceholderFn() {
	return true;
}
