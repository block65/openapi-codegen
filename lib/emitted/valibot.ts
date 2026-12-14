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

export function isAnyValue() {
	return true;
}
