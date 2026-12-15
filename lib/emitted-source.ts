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

function loadEmittedModule(name: EmittedFile) {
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

// Drops the export so a generated file can declare a local copy of a `lib/emitted` function
export function getEmittedFunction(file: EmittedFile, name: string) {
	const declaration = loadEmittedModule(file).getFunctionOrThrow(name);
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
function collectReferencedDeclarations(file: EmittedFile, name: string) {
	return new Set(
		loadEmittedModule(file)
			.getFunctionOrThrow(name)
			.getDescendantsOfKind(SyntaxKind.Identifier)
			.flatMap((identifier) => identifier.getSymbol()?.getDeclarations() ?? []),
	);
}

// Lists the variables in `lib/emitted` that a function there refers to, unexported
export function collectVariableDependencies(file: EmittedFile, name: string) {
	const referenced = collectReferencedDeclarations(file, name);

	return loadEmittedModule(file)
		.getVariableStatements()
		.filter((statement) =>
			statement
				.getDeclarations()
				.some((declaration) => referenced.has(declaration)),
		)
		.map((statement) => buildVariableStructure(statement));
}

// Lists the type aliases in `lib/emitted` that a function there refers to, unexported
export function collectTypeAliasDependencies(file: EmittedFile, name: string) {
	const referenced = collectReferencedDeclarations(file, name);

	return loadEmittedModule(file)
		.getTypeAliases()
		.filter((alias) => referenced.has(alias))
		.map((alias) => getEmittedTypeAlias(file, alias.getName()));
}

// Names the type that a type guard in `lib/emitted` narrows its input to
export function getGuardedTypeName(file: EmittedFile, name: string) {
	const returnType = loadEmittedModule(file)
		.getFunctionOrThrow(name)
		.getReturnTypeNodeOrThrow();

	if (!Node.isTypePredicate(returnType)) {
		throw new Error(`${name} must be a type guard`);
	}

	return returnType.getTypeNodeOrThrow().getText();
}

// Drops the export so a generated file can declare a local copy of a `lib/emitted` type alias
export function getEmittedTypeAlias(file: EmittedFile, name: string) {
	const declaration = loadEmittedModule(file).getTypeAliasOrThrow(name);

	return {
		...declaration.getStructure(),
		isExported: false,
		type: print(declaration.getTypeNodeOrThrow()),
	};
}

// Drops the export so a generated file can declare a local copy of a `lib/emitted` variable
export function getEmittedVariable(file: EmittedFile, name: string) {
	return buildVariableStructure(
		loadEmittedModule(file).getVariableStatementOrThrow(name),
	);
}

function buildVariableStructure(statement: VariableStatement) {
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
