import path from "node:path";
import process from "node:process";
import { PluginMetadataGenerator } from "@nestjs/cli/lib/compiler/plugins/plugin-metadata-generator";
import { ReadonlyVisitor } from "@nestjs/swagger/dist/plugin";

const cwd = process.cwd();

const generator = new PluginMetadataGenerator();
generator.generate({
	visitors: [
		new ReadonlyVisitor({
			introspectComments: true,
			dtoFileNameSuffix: [".dto", ".vo"],
			pathToSource: path.resolve(cwd, "src"),
		}),
	],
	outputDir: path.resolve(cwd, "src"),
	watch: true,
	tsconfigPath: "tsconfig.json",
});
