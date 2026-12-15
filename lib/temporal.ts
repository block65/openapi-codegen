/**
 * Maps an RFC 3339 temporal format to its predicate, type and message. The
 * predicate names the generated function that checks a value. The type is the
 * template literal every match satisfies, and the message names the format in
 * a failed check
 */
export function maybeFindTemporalFormat(format: string | undefined) {
	switch (format) {
		case "date":
			return {
				message: '"date"',
				predicate: "isDate",
				type: "`${number}-${number}-${number}`",
			};
		case "time":
			return {
				message: '"time"',
				predicate: "isTime",
				type: "`${number}:${number}:${number}${string}`",
			};
		case "date-time":
			return {
				message: '"date-time"',
				predicate: "isDateTime",
				type: '`${number}-${number}-${number}${"T" | "t" | " "}${number}:${number}:${number}${string}`',
			};
		case "duration":
			return {
				message: '"duration"',
				predicate: "isDuration",
				type: "`P${string}`",
			};
		default:
			return;
	}
}

// A string schema without a temporal format types as `string`
export function stringTypeForFormat(format: string | undefined) {
	const temporal = maybeFindTemporalFormat(format);

	if (!temporal) {
		return "string";
	}

	return temporal.type;
}
