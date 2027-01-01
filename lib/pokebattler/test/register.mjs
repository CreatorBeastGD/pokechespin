// Lets node read this project's files as Next.js does: TypeScript, imports without ".ts", "@/" for src/.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SRC = new URL("../../../src/", import.meta.url).href;
const ENDINGS = ["", ".ts", ".tsx", "/index.ts"];

registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith("@/") ? SRC + specifier.slice(2) : specifier.startsWith(".") && context.parentURL ? new URL(specifier, context.parentURL).href : null;
    const found = base && ENDINGS.map((ending) => base + ending).find((url) => /\.\w+$/.test(url) && existsSync(fileURLToPath(url)));
    return next(found ?? specifier, context);
  },
  load(url, context, next) {
    if (!/\.tsx?$/.test(url) || url.includes("/node_modules/")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, inlineSourceMap: true },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

