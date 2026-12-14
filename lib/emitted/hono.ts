import { PublicValidationError } from "@block65/rest-client";
import { sValidator } from "@hono/standard-validator";
import type { ValidationTargets } from "hono";

export type StandardSchema = Parameters<typeof sValidator>[1];

export function validate<
	TSchema extends StandardSchema,
	TTarget extends keyof ValidationTargets,
>(target: TTarget, schema: TSchema) {
	return sValidator(target, schema, (result) => {
		if (!result.success) {
			throw PublicValidationError.fromIssues(result.error);
		}
	});
}
