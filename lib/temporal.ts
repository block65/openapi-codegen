/**
 * Maps an RFC 3339 temporal format to its test, type and message. The test is
 * the name of the generated function that checks the format. The type is the
 * template literal every match satisfies, and the message names the format in
 * a failed test
 */
export function temporalFormat(format: string | undefined) {
	switch (format) {
		case "date":
			return {
				message: '"date"',
				test: "isDate",
				type: "`${number}-${number}-${number}`",
			};
		case "time":
			return {
				message: '"time"',
				test: "isTime",
				type: "`${number}:${number}:${number}${string}`",
			};
		case "date-time":
			return {
				message: '"date-time"',
				test: "isDateTime",
				type: '`${number}-${number}-${number}${"T" | "t" | " "}${number}:${number}:${number}${string}`',
			};
		case "duration":
			return {
				message: '"duration"',
				test: "isDuration",
				type: "`P${string}`",
			};
		default:
			return;
	}
}

// A string schema without a temporal format types as `string`
export function stringTypeForFormat(format: string | undefined) {
	const temporal = temporalFormat(format);

	if (!temporal) {
		return "string";
	}

	return temporal.type;
}
