// RFC 3339 departs from ISO 8601 in ways these patterns encode. `date-time`
// and `time` require an offset. The seconds field admits a leap second of
// `60`. `T` and `Z` may be lower case, and a space may separate the date from
// the time. `duration` follows the ISO 8601 grammar in Appendix A
export function isDate(input: unknown) {
	return (
		typeof input === "string" &&
		/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u.test(input) &&
		Number(input.slice(8, 10)) <=
			Temporal.PlainYearMonth.from(input.slice(0, 7)).daysInMonth
	);
}

export function isTime(input: unknown) {
	return (
		typeof input === "string" &&
		/^([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u.test(
			input,
		)
	);
}

export function isDateTime(input: unknown) {
	return (
		typeof input === "string" &&
		/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[Tt ]([01]\d|2[0-3]):[0-5]\d:([0-5]\d|60)(\.\d+)?([Zz]|[+-]([01]\d|2[0-3]):[0-5]\d)$/u.test(
			input,
		) &&
		Number(input.slice(8, 10)) <=
			Temporal.PlainYearMonth.from(input.slice(0, 7)).daysInMonth
	);
}

export function isDuration(input: unknown) {
	return (
		typeof input === "string" &&
		/^P(?!$)((\d+Y)?(\d+M)?(\d+W)?(\d+D)?)(T(?=\d)(\d+H)?(\d+M)?(\d+(\.\d+)?S)?)?$/u.test(
			input,
		)
	);
}
