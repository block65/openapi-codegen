import path from "node:path";
import { type Node, Project, StructureKind, SyntaxKind, ts } from "ts-morph";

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
	const statement = emittedFile(file).getVariableStatementOrThrow(name);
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

/**
 * A function from `lib/emitted` with one return statement, as an arrow
 * function for a generated call to take, with its parameter types removed
 */
export function emittedArrow(file: string, name: string) {
	const declaration = emittedFile(file).getFunctionOrThrow(name);
	const [statement, ...rest] = declaration.getStatements();

	if (!statement?.isKind(SyntaxKind.ReturnStatement) || rest.length > 0) {
		throw new Error(`${name} must be a single return statement`);
	}

	const parameters = declaration
		.getParameters()
		.map((parameter) => parameter.getName())
		.join(", ");

	let returned = statement.getExpressionOrThrow();

	// the parentheses that hold a multi-line return are not part of the value
	while (returned.isKind(SyntaxKind.ParenthesizedExpression)) {
		returned = returned.getExpression();
	}

	return `(${parameters}) => ${print(returned)}`;
}
