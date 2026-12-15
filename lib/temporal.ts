import { readGuardedTypeName, readEmittedTypeAlias } from "./emitted-source.ts";
import * as temporal from "./emitted/temporal.ts";

// Picks the emitted predicate that checks a value against an RFC 3339 temporal format
export function maybeGetTemporalPredicate(format: string | undefined) {
	switch (format) {
		case "date":
			return temporal.isDate;
		case "time":
			return temporal.isTime;
		case "date-time":
			return temporal.isDateTime;
		case "duration":
			return temporal.isDuration;
		default:
			return;
	}
}

// A string schema without a temporal format types as `string`
export function stringTypeForFormat(format: string | undefined) {
	const predicate = maybeGetTemporalPredicate(format);

	if (!predicate) {
		return "string";
	}

	return readEmittedTypeAlias(
		"temporal.ts",
		readGuardedTypeName("temporal.ts", predicate.name),
	).type;
}
