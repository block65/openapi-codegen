import path from "node:path";
import {
	Node,
	Project,
	StructureKind,
	SyntaxKind,
	ts,
	type VariableStatement,
} from "ts-morph";

const project = new Project({
	skipAddingFilesFromTsConfig: true,
	skipFileDependencyResolution: true,
});

const printer = ts.createPrinter({ removeComments: true });

// Names a module in `lib/emitted`
type EmittedFile = "commands.ts" | "hono.ts" | "temporal.ts" | "valibot.ts";

function emittedFile(name: EmittedFile) {
	const filePath = path.join(import.meta.dirname, "emitted", name);

	return (
		project.getSourceFile(filePath) ?? project.addSourceFileAtPath(filePath)
	);
}

// Prints a node in the printer's layout, so the source formatting stays in lib
function print(node: Node) {
	return printer.printNode(
		ts.EmitHint.Unspecified,
		node.compilerNode,
		node.getSourceFile().compilerNode,
	);
}

// A function from `lib/emitted`, unexported, for a generated file to declare
export function emittedFunction(file: EmittedFile, name: string) {
	const declaration = emittedFile(file).getFunctionOrThrow(name);
	const structure = declaration.getStructure();

	if (structure.kind !== StructureKind.Function) {
		throw new Error(`${name} must be a function implementation`);
	}

	return {
		...structure,
		isExported: false,
		statements: declaration
			.getStatements()
			.map((statement) => print(statement)),
	};
}

// Collects the declarations that the identifiers in a function in `lib/emitted` resolve to
function referencedDeclarations(file: EmittedFile, name: string) {
	return new Set(
		emittedFile(file)
			.getFunctionOrThrow(name)
			.getDescendantsOfKind(SyntaxKind.Identifier)
			.flatMap((identifier) => identifier.getSymbol()?.getDeclarations() ?? []),
	);
}

// Lists the variables in `lib/emitted` that a function there refers to, unexported
export function emittedDependencies(file: EmittedFile, name: string) {
	const referenced = referencedDeclarations(file, name);

	return emittedFile(file)
		.getVariableStatements()
		.filter((statement) =>
			statement
				.getDeclarations()
				.some((declaration) => referenced.has(declaration)),
		)
		.map((statement) => variableStructure(statement));
}

// Lists the type aliases in `lib/emitted` that a function there refers to, unexported
export function emittedTypeDependencies(file: EmittedFile, name: string) {
	const referenced = referencedDeclarations(file, name);

	return emittedFile(file)
		.getTypeAliases()
		.filter((alias) => referenced.has(alias))
		.map((alias) => emittedTypeAlias(file, alias.getName()));
}

// Names the type that a type guard in `lib/emitted` narrows its input to
export function emittedGuardedType(file: EmittedFile, name: string) {
	const returnType = emittedFile(file)
		.getFunctionOrThrow(name)
		.getReturnTypeNodeOrThrow();

	if (!Node.isTypePredicate(returnType)) {
		throw new Error(`${name} must be a type guard`);
	}

	return returnType.getTypeNodeOrThrow().getText();
}

// A type alias from `lib/emitted`, unexported, for a generated file to declare
export function emittedTypeAlias(file: EmittedFile, name: string) {
	const declaration = emittedFile(file).getTypeAliasOrThrow(name);

	return {
		...declaration.getStructure(),
		isExported: false,
		type: print(declaration.getTypeNodeOrThrow()),
	};
}

// A variable from `lib/emitted`, unexported, for a generated file to declare
export function emittedVariable(file: EmittedFile, name: string) {
	return variableStructure(emittedFile(file).getVariableStatementOrThrow(name));
}

function variableStructure(statement: VariableStatement) {
	const structure = statement.getStructure();

	return {
		...structure,
		isExported: false,
		declarations: statement.getDeclarations().map((declaration) =>
			Object.assign(declaration.getStructure(), {
				initializer: print(declaration.getInitializerOrThrow()),
			}),
		),
	};
}
