import path from "node:path";
import {
	type Node,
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

function emittedFile(name: string) {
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
export function emittedFunction(file: string, name: string) {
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

// Lists the variables in `lib/emitted` that a function there refers to, unexported
export function emittedDependencies(file: string, name: string) {
	const source = emittedFile(file);
	const referenced = new Set(
		source
			.getFunctionOrThrow(name)
			.getDescendantsOfKind(SyntaxKind.Identifier)
			.map((identifier) => identifier.getText()),
	);

	return source
		.getVariableStatements()
		.filter((statement) =>
			statement
				.getDeclarations()
				.some((declaration) => referenced.has(declaration.getName())),
		)
		.map((statement) => variableStructure(statement));
}

// A type alias from `lib/emitted`, unexported, for a generated file to declare
export function emittedTypeAlias(file: string, name: string) {
	const declaration = emittedFile(file).getTypeAliasOrThrow(name);

	return {
		...declaration.getStructure(),
		isExported: false,
		type: print(declaration.getTypeNodeOrThrow()),
	};
}

// A variable from `lib/emitted`, unexported, for a generated file to declare
export function emittedVariable(file: string, name: string) {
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
