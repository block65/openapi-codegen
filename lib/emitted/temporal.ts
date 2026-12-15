// Matches an RFC 3339 full-date with any day from 01 to 31
const datePattern = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u;

// Matches an RFC 3339 full-time, which requires an offset and allows a leap second of 60
const timePattern =
	/^([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u;

// Matches an RFC 3339 date-time, with `T`, `t` or a space between the date and the time
const dateTimePattern =
	/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[Tt ]([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u;

// Matches an ISO 8601 duration as RFC 3339 Appendix A defines it
const durationPattern =
	/^P(?!$)((\d+Y)?(\d+M)?(\d+W)?(\d+D)?)(T(?=\d)(\d+H)?(\d+M)?(\d+(\.\d+)?S)?)?$/u;

// Each type is the template literal that every string its guard accepts satisfies
export type DateString = `${number}-${number}-${number}`;

export type TimeString = `${number}:${number}:${number}${string}`;

export type DateTimeString =
	`${number}-${number}-${number}${"T" | "t" | " "}${number}:${number}:${number}${string}`;

export type DurationString = `P${string}`;

export function isDate(input: unknown): input is DateString {
	return (
		typeof input === "string" &&
		datePattern.test(input) &&
		Number(input.slice(8, 10)) <=
			Temporal.PlainYearMonth.from(input.slice(0, 7)).daysInMonth
	);
}

export function isTime(input: unknown): input is TimeString {
	return typeof input === "string" && timePattern.test(input);
}

export function isDateTime(input: unknown): input is DateTimeString {
	return (
		typeof input === "string" &&
		dateTimePattern.test(input) &&
		Number(input.slice(8, 10)) <=
			Temporal.PlainYearMonth.from(input.slice(0, 7)).daysInMonth
	);
}

export function isDuration(input: unknown): input is DurationString {
	return typeof input === "string" && durationPattern.test(input);
}
