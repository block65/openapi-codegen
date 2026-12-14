import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { oas30, oas32 } from "openapi3-ts";
import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { processOpenApiDocument } from "../lib/process-document.ts";

type SuiteTest = { description: string; data: unknown; valid: boolean };
type SuiteGroup = {
	description: string;
	compatibility?: string;
	schema: oas30.SchemaObject;
	tests: SuiteTest[];
};

const suiteDir = path.join(
	import.meta.dirname,
	"fixtures",
	"json-schema-test-suite",
);

const suiteFiles = [
	"pattern",
	"minLength",
	"maxLength",
	"minimum",
	"maximum",
	"ecmascript-regex",
	"non-bmp-regex",
];

// OAS 3.0 takes draft 4's boolean exclusive bounds, OAS 3.1 takes 2020-12
function listDialects(compatibility: string | undefined) {
	if (compatibility === undefined) {
		return ["3.0.3", "3.1.0"];
	}
	return compatibility.includes("<=4") ? ["3.0.3"] : ["3.1.0"];
}

function instanceType(schema: oas30.SchemaObject) {
	return "minimum" in schema ||
		"maximum" in schema ||
		"exclusiveMinimum" in schema ||
		"exclusiveMaximum" in schema
		? "number"
		: "string";
}

function isOfType(type: string, data: unknown) {
	return type === "number"
		? typeof data === "number"
		: typeof data === "string";
}

type Case = {
	name: string;
	file: string;
	group: string;
	schema: oas30.SchemaObject;
	tests: SuiteTest[];
};

function collectCases(dialect: string) {
	const cases: Case[] = [];

	for (const file of suiteFiles) {
		const { tests: groups }: { tests: SuiteGroup[] } = JSON.parse(
			readFileSync(path.join(suiteDir, `${file}.json`), "utf-8"),
		);

		for (const group of groups) {
			// patternProperties and other object keywords are out of scope here
			if (
				"patternProperties" in group.schema ||
				!listDialects(group.compatibility).includes(dialect)
			) {
				continue;
			}

			const type = instanceType(group.schema);

			cases.push({
				name: `Case${cases.length}`,
				file,
				group: group.description,
				schema: { type, ...group.schema },
				tests: group.tests.filter((t) => isOfType(type, t.data)),
			});
		}
	}

	return cases;
}

async function loadValidators(name: string, document: oas32.OpenAPIObject) {
	const outputDir = path.join(import.meta.dirname, ".generated", name);
	const result = await processOpenApiDocument(outputDir, document);

	await mkdir(outputDir, { recursive: true });
	await Promise.all(
		[result.valibotFile, result.typesFile].map((file) =>
			writeFile(file.getFilePath(), file.getFullText()),
		),
	);

	const validators: Record<string, v.GenericSchema> = await import(
		result.valibotFile.getFilePath()
	);

	return validators;
}

function validator(validators: Record<string, v.GenericSchema>, name: string) {
	const schema = validators[name];
	if (!schema) {
		throw new Error(`no ${name} in the generated validators`);
	}
	return schema;
}

// 3.0 cases use boolean exclusive bounds that the 3.2 type rejects
function buildDocument(
	openapi: string,
	schemas: Record<string, oas30.SchemaObject | oas32.SchemaObject>,
): oas32.OpenAPIObject {
	return {
		openapi,
		info: { title: "Test", version: "1.0.0" },
		paths: {},
		// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- processOpenApiDocument reads both dialects
		components: { schemas: schemas as Record<string, oas32.SchemaObject> },
	};
}

describe.each(["3.0.3", "3.1.0"])(
	"JSON Schema Test Suite, OAS %s",
	async (dialect) => {
		const cases = collectCases(dialect);
		const validators = await loadValidators(
			`spec-keywords-${dialect}`,
			buildDocument(
				dialect,
				Object.fromEntries(cases.map((c) => [c.name, c.schema])),
			),
		);

		describe.each(cases)("$file: $group", (c) => {
			test.each(c.tests)("$description", ({ data, valid }) => {
				// the input and wire schemas both hold to the suite
				const variants = [
					`input${c.name}Schema`,
					`case${c.name.slice(4)}Schema`,
				];

				expect(
					variants.filter(
						(variant) =>
							v.safeParse(validator(validators, variant), data).success !==
							valid,
					),
				).toEqual([]);
			});
		});
	},
);

// https://github.com/block65/openapi-codegen/issues/38
test("the issue's reproduction validates as JSON Schema requires", async () => {
	const validators = await loadValidators(
		"spec-keywords-issue-38",
		buildDocument("3.1.0", {
			Name: { type: "string", pattern: String.raw`^\p{Lu}\p{Ll}+$` },
			Code: { type: "string", minLength: 2, maxLength: 3 },
			Price: { type: "number", exclusiveMinimum: 0, exclusiveMaximum: 100 },
			Rate: { type: "number", minimum: 0, exclusiveMinimum: true },
		}),
	);

	expect(
		[
			["nameSchema", "Alice"],
			["nameSchema", "Émile"],
			["codeSchema", "😀😀"],
			["codeSchema", "😀"],
			["priceSchema", -1],
			["priceSchema", 0],
			["priceSchema", 100],
			["rateSchema", 0],
		].map(
			([name, data]) =>
				v.safeParse(validator(validators, String(name)), data).success,
		),
	).toEqual([true, true, true, false, false, false, false, false]);
});

test("int64 bounds hold exclusive on every wire branch", async () => {
	const validators = await loadValidators(
		"spec-keywords-int64",
		buildDocument("3.1.0", {
			Count: {
				type: "integer",
				format: "int64",
				exclusiveMinimum: 0,
				exclusiveMaximum: 10,
			},
		}),
	);
	const count = validator(validators, "countSchema");
	const outside = [0, "0", 0n, 10, "10", 10n, -1, "-1"];
	const inside = [1, "1", 1n, 9, "9", 9n];

	expect(outside.filter((data) => v.safeParse(count, data).success)).toEqual(
		[],
	);
	expect(inside.filter((data) => !v.safeParse(count, data).success)).toEqual(
		[],
	);
});

test("an OAS 3.0 int64 takes a boolean exclusive bound", async () => {
	const validators = await loadValidators(
		"spec-keywords-int64-30",
		buildDocument("3.0.3", {
			Count: {
				type: "integer",
				format: "int64",
				minimum: 0,
				exclusiveMinimum: true,
			},
		}),
	);
	const count = validator(validators, "countSchema");

	expect(v.safeParse(count, "0").success).toBe(false);
	expect(v.safeParse(count, 0n).success).toBe(false);
	expect(v.safeParse(count, "1").success).toBe(true);
});

test("a pattern that is not a valid Unicode regex stops generation", async () => {
	await expect(
		processOpenApiDocument(
			path.join(import.meta.dirname, ".generated", "spec-keywords-bad"),
			buildDocument("3.1.0", {
				Dashed: { type: "string", pattern: String.raw`^a\-b$` },
			}),
		),
	).rejects.toThrow(String.raw`pattern "^a\\-b$" is not a valid Unicode regex`);
});
