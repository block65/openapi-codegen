import { defineConfig } from "@block65/shared-config/oxlint";

export default defineConfig({
	// a consumer's config enables the valibot group, so the fixtures lint under it
	groups: { vitest: "on", valibot: "on" },

	overrides: [
		{
			// third-party documents that leave their objects open
			files: [
				"__tests__/fixtures/docker/valibot.ts",
				"__tests__/fixtures/openai/valibot.ts",
				"__tests__/fixtures/petstore/valibot.ts",
			],
			rules: { "block65/prefer-strict-object": "off" },
		},
		{
			// `alwaysTruePlaceholderFn` returns true for every input, which a question
			// prefix would misdescribe. The fixtures' other helpers are copies from
			// `lib/emitted`, which stays checked
			files: ["lib/emitted/valibot.ts", "__tests__/fixtures/*/valibot.ts"],
			rules: { "block65/require-predicate-prefix": "off" },
		},
	],
});
