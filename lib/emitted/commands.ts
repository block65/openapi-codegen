export function encodePath(strings: TemplateStringsArray, ...values: string[]) {
	return String.raw(
		{ raw: strings },
		...values.map((value) => encodeURIComponent(value)),
	);
}
