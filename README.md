# @block65/openapi-codegen

Generates a typed client, valibot schemas and Hono middleware from an OpenAPI
document.

```sh
pnpm exec openapi-codegen -i openapi.json -o src/generated
```

## Peer dependencies of generated code

The generated files import these packages. They are declared as
`peerDependencies` here, so installing this generator reports what is missing —
but the generated code usually lives in a **different** package from the one
that depends on the generator, and nothing can add them to that package's
`package.json` for you. Add them wherever the generated output is compiled and
run.

| package                    | version   | needed by                            |
| -------------------------- | --------- | ------------------------------------ |
| `@block65/rest-client`     | `^16.0.2` | `commands.ts`, `main.ts`, `hono.ts`  |
| `type-fest`                | `^6.0.3`  | `commands.ts`, `main.ts`, `types.ts` |
| `valibot`                  | `^1.6.0`  | `valibot.ts`                         |
| `hono`                     | `^5.0.2`  | `hono.ts`                            |
| `@hono/standard-validator` | `^0.4.1`  | `hono.ts`                            |

`commands-validated.ts` and `enums.ts` import nothing external.

A client that never serves requests can skip `hono` and
`@hono/standard-validator` by leaving `hono.ts` out of its build. A client that
never validates responses can also skip `valibot` by leaving out `valibot.ts` and
`commands-validated.ts`, which imports it.

## TypeScript settings for generated code

The generated files import each other by their real names, such as
`./types.ts`. The tsconfig that compiles them needs
`allowImportingTsExtensions`, together with `noEmit`, `emitDeclarationOnly` or
`rewriteRelativeImportExtensions`. The `@block65/tsconfig` presets set these.

## Temporal

`valibot.ts` uses the global `Temporal` to check that a `date` or `date-time`
names a real day. The runtime needs `Temporal`, and the tsconfig needs
`esnext.temporal` in `lib`. Node.js 26 has it. A browser without it, such as
Safari, needs a polyfill.

## Query strings on the server

Generated `hono.ts` validates the query exactly as Hono parsed it. It decodes
nothing, so these encodings reach the schema in a shape the schema rejects:

| sent          | Hono gives the validator | schema wants        |
| ------------- | ------------------------ | ------------------- |
| `?tags=cat`   | `"cat"`                  | an array            |
| `?tags=a,b`   | `"a,b"`                  | `["a", "b"]`        |
| `?tags=a%20b` | `"a b"`                  | `["a", "b"]`        |
| `?tags=a\|b`  | `"a\|b"`                 | `["a", "b"]`        |
| `?at[gt]=1`   | key `"at[gt]"`           | `{ at: { gt: 1 } }` |

A single value for a repeated-key array is the common one, and it is what a
client sends for a one-item array.

A rejected query throws `PublicValidationError`, so the status a caller sees
is whatever its own error handler returns for that error.

A consumer whose clients send any of these decodes the query before the
generated middleware validates it, or supplies its own middleware in place of
the generated one. The per-operation query spec is exported for that purpose,
carrying the `style` and `explode` each parameter declares:

```ts
import { listPetsQueryParams } from "./generated/hono.ts";
```

The client half is already handled: a generated command names the
`@block65/rest-client` serializer for the style its document states, and
inherits `formExplodeSerializer` — form with explode, the OpenAPI default —
when it names none. One serializer covers a whole operation, so an operation
whose query parameters need two of them stops generation.

## Linting generated output

The generated JSDoc is transcribed from the OpenAPI document, so the prose is
the document author's and the comment rules judge it unfairly. Query parameter
names, schema nesting and the optionality of inputs are the document's contract
too.

After writing, the generator runs your project's own oxlint over the output,
with your config. Each file gets a directive that turns off only the rules on
that exemption list which fired in it:

```ts
// oxlint-disable block65/no-narrative-comment, block65/prefer-exact-optional
```

An object schema the document leaves open is never exempt: it stays a lint
error until the document sets `additionalProperties: false`. A header schema is
the exception, because a request carries headers the document does not name.
Where the rule fires on one, the generator brackets that declaration with a
disable and enable naming the reason.

No lint config is needed for generated code. Anything else the output trips is
a bug in the generator, so report it rather than turning the rule off.

Every run relints every file, so the directives follow your current lint
config. Without oxlint in the project, or with a config that fails to load,
the files get no directive.

## Object strictness comes from the document

`additionalProperties: false` emits `v.strictObject`, which rejects unknown
keys. An absent `additionalProperties` emits `v.looseObject`, because JSON
Schema allows unknown keys by default and the generated client follows the
document. Declare `additionalProperties: false` on a schema that is meant to be
closed.

Path and query parameters are always strict, because an OpenAPI parameter list
is exhaustive.
