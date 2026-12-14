// Rejects a day its month lacks, as the format regexes admit any day from 01 to 31
const dayExists =
	"Number(input.slice(8, 10)) <= Temporal.PlainYearMonth.from(input.slice(0, 7)).daysInMonth";

/**
 * Maps an RFC 3339 temporal format to the expression that tests `input`, the
 * template-literal type every match satisfies, and the string literal a
 * failed test reports
 */
export function temporalFormat(format: string | undefined) {
	// RFC 3339 departs from ISO 8601 in ways these patterns encode. `date-time`
	// and `time` require an offset. The seconds field admits a leap second of
	// `60`. `T` and `Z` may be lower case, and a space may separate the date
	// from the time. `duration` follows the ISO 8601 grammar in Appendix A
	switch (format) {
		case "date":
			return {
				message: '"date"',
				test: String.raw`/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u.test(input) && ${dayExists}`,
				type: "`${number}-${number}-${number}`",
			};
		case "time":
			return {
				message: '"time"',
				test: String.raw`/^([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u.test(input)`,
				type: "`${number}:${number}:${number}${string}`",
			};
		case "date-time":
			return {
				message: '"date-time"',
				test: String.raw`/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[Tt ]([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u.test(input) && ${dayExists}`,
				type: '`${number}-${number}-${number}${"T" | "t" | " "}${number}:${number}:${number}${string}`',
			};
		case "duration":
			return {
				message: '"duration"',
				test: String.raw`/^P(?!$)((\d+Y)?(\d+M)?(\d+W)?(\d+D)?)(T(?=\d)(\d+H)?(\d+M)?(\d+(\.\d+)?S)?)?$/u.test(input)`,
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
