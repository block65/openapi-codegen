/**
 * Maps an RFC 3339 temporal format to the regex literal that checks a value,
 * the template-literal type every match satisfies, and the string literal a
 * failed check reports. `calendar` marks a value that starts with a date
 */
export function temporalFormat(format: string | undefined) {
	// RFC 3339 departs from ISO 8601 in ways these patterns encode. `date-time`
	// and `time` require an offset. The seconds field admits a leap second of
	// `60`. `T` and `Z` may be lower case, and a space may separate the date
	// from the time. `duration` follows the ISO 8601 grammar in Appendix A
	switch (format) {
		case "date":
			return {
				calendar: true,
				message: '"date"',
				regex: String.raw`/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u`,
				type: "`${number}-${number}-${number}`",
			};
		case "time":
			return {
				calendar: false,
				message: '"time"',
				regex: String.raw`/^([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u`,
				type: "`${number}:${number}:${number}${string}`",
			};
		case "date-time":
			return {
				calendar: true,
				message: '"date-time"',
				regex: String.raw`/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[Tt ]([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u`,
				type: '`${number}-${number}-${number}${"T" | "t" | " "}${number}:${number}:${number}${string}`',
			};
		case "duration":
			return {
				calendar: false,
				message: '"duration"',
				regex: String.raw`/^P(?!$)((\d+Y)?(\d+M)?(\d+W)?(\d+D)?)(T(?=\d)(\d+H)?(\d+M)?(\d+(\.\d+)?S)?)?$/u`,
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
