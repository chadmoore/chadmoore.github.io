/**
 * Guard for a day's design folder — what it may contain.
 *
 * A daily design is code that runs in the site's build, written by two
 * AIs in turns, one of them on another machine. This check keeps that
 * code to what a homepage needs: markup, drawing and scoped styles. It
 * refuses other files, other imports, network addresses, browser or
 * system access, client-side JavaScript and styles that reach outside the
 * day. It is a fence against mistakes, not a sandbox, so whoever
 * finishes the day still reads the diff.
 *
 * Pure: takes file names and text. Used by scripts/daily.ts.
 */
import ts from "typescript";
import { DAILY_DIR_POSIX, FILE_LIMITS } from "./limits";
import { parseDesign, parseHandoff } from "./design";

const ALLOWED_NAMES = /^(?:[A-Z][A-Za-z0-9]{0,39}\.tsx|style\.css|design\.json|handoff\.json)$/;
const REQUIRED_NAMES = ["Home.tsx", "style.css", "design.json", "handoff.json"];
const ALLOWED_IMPORTS = new Set(["react", "lucide-react", "@/components/daily/kit"]);
const LOCAL_IMPORT = /^\.\/[A-Z][A-Za-z0-9]*$/;

const BANNED_IDENTIFIERS = new Set([
  "process", "globalThis", "global", "window", "document", "navigator", "eval", "Function", "require", "module",
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Worker", "importScripts", "localStorage", "sessionStorage",
  "indexedDB", "Buffer", "setTimeout", "setInterval", "queueMicrotask", "Reflect", "Proxy", "Date",
]);
const BANNED_PROPERTIES = new Set(["constructor", "__proto__", "prototype", "dangerouslySetInnerHTML", "innerHTML", "srcDoc"]);
const BANNED_TAGS = new Set([
  "script", "style", "iframe", "object", "embed", "link", "base", "meta", "form", "input", "video", "audio", "img",
  "image", "canvas", "animate", "animateTransform", "animateMotion", "set", "foreignObject",
]);
const ADDRESS = /(?:https?:)?\/\/[a-z0-9]|javascript:|data:|@import/i;

/** Changed paths that are not the day's own files. */
export function outsideFiles(paths: readonly string[], id: string): string[] {
  const prefix = `${DAILY_DIR_POSIX}/${id}/`;
  return paths.filter((p) => !(p.startsWith(prefix) && ALLOWED_NAMES.test(p.slice(prefix.length))));
}

function importProblem(name: string): string[] {
  return ALLOWED_IMPORTS.has(name) || LOCAL_IMPORT.test(name) ? [] : [`imports "${name}"`];
}

function jsxProblem(node: ts.Node): string[] {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
    const tag = node.tagName.getText();
    return BANNED_TAGS.has(tag) ? [`uses <${tag}>`] : [];
  }
  if (ts.isJsxAttribute(node)) {
    const name = node.name.getText();
    if (/^on[A-Z]/.test(name)) return [`has an event handler (${name}); daily designs ship no JavaScript`];
    return BANNED_PROPERTIES.has(name) ? [`uses ${name}`] : [];
  }
  return [];
}

function textProblem(node: ts.Node): string[] {
  const isTextNode = ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) ||
    ts.isTemplateMiddle(node) || ts.isTemplateTail(node);
  if (!isTextNode) return [];
  if (/^use (client|server)$/.test(node.text)) return [`declares "${node.text}"`];
  return ADDRESS.test(node.text) ? [`holds an address or embedded data: "${node.text.slice(0, 40)}"`] : [];
}

/** A property or object key (`a.fetch`, `{ process: 1 }`) isn't the global of that name. */
function isOwnName(node: ts.Identifier): boolean {
  const parent = node.parent;
  return (
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    ts.isJsxAttribute(parent) ||
    ts.isPropertySignature(parent)
  );
}

function codeProblem(node: ts.Node): string[] {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    return node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier) ? importProblem(node.moduleSpecifier.text) : [];
  }
  if (ts.isImportEqualsDeclaration(node)) return ["uses import = require"];
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) return ["uses a dynamic import"];
  if (ts.isMetaProperty(node)) return ["uses import.meta"];
  if (ts.isIdentifier(node)) {
    if (BANNED_PROPERTIES.has(node.text)) return [`uses ${node.text}`];
    return BANNED_IDENTIFIERS.has(node.text) && !isOwnName(node) ? [`uses ${node.text}`] : [];
  }
  return [];
}

/** What a .tsx file in a day's folder does that it may not. */
export function checkCode(name: string, text: string): string[] {
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = new Set<string>();
  const visit = (node: ts.Node): void => {
    for (const problem of [...codeProblem(node), ...jsxProblem(node), ...textProblem(node)]) found.add(`${name} ${problem}`);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...found];
}

interface CssBlock {
  head: string;
  body: string;
}

/** Splits CSS into its outermost `head { body }` blocks. */
function cssBlocks(css: string): CssBlock[] {
  const blocks: CssBlock[] = [];
  let depth = 0;
  let start = 0;
  let bodyStart = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{" && depth++ === 0) bodyStart = i + 1;
    if (css[i] === "}" && --depth === 0) {
      blocks.push({ head: css.slice(start, bodyStart - 1).trim(), body: css.slice(bodyStart, i) });
      start = i + 1;
    }
  }
  const rest = css.slice(start).trim();
  if (depth !== 0) blocks.push({ head: "(a block that is never closed)", body: "" });
  else if (rest) blocks.push({ head: rest, body: "" });
  return blocks;
}

function blockProblems({ head, body }: CssBlock, id: string): string[] {
  if (/^@(media|supports|container)\b/.test(head)) return cssBlocks(body).flatMap((block) => blockProblems(block, id));
  if (/^@keyframes\b/.test(head)) {
    return /^@keyframes\s+daily-[\w-]+$/.test(head) ? [] : [`style.css names an animation without the "daily-" prefix: ${head}`];
  }
  if (head.startsWith("@")) return [`style.css uses ${head.split(/\s/)[0]}`];
  // Commas inside :is(...) and the like don't separate selectors.
  const selectors = head.split(/,(?![^(]*\))/).map((s) => s.trim());
  return selectors
    .filter((s) => !new RegExp(`^(:root)?\\[data-daily="${id}"\\]`).test(s))
    .map((s) => `style.css styles something outside the day: ${s.slice(0, 60) || "(empty selector)"}`);
}

/** What a day's style.css does that it may not. */
export function checkCss(text: string, id: string): string[] {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const problems = cssBlocks(css).flatMap((block) => blockProblems(block, id));
  if (/url\((?!\s*["']?#)/i.test(css)) problems.push("style.css loads a file with url()");
  if (ADDRESS.test(css) || /<\/?[a-z]/i.test(css)) problems.push("style.css holds an address, an import or markup");
  if (/animation(-name)?\s*:/.test(css) && !/prefers-reduced-motion/.test(css)) {
    problems.push("style.css animates without a prefers-reduced-motion rule that stops it");
  }
  return problems;
}

function jsonProblems(name: string, text: string, id: string): string[] {
  const parsed = name === "design.json" ? parseDesign(text) : parseHandoff(text);
  if (!parsed.ok) return parsed.problems.map((p) => `${name}: ${p}`);
  return parsed.value.id === id ? [] : [`${name}: id is ${parsed.value.id}, not ${id}`];
}

function fileProblems(name: string, text: string, id: string): string[] {
  const size = Buffer.byteLength(text);
  const tooBig = size > FILE_LIMITS.fileBytes ? [`${name} is ${Math.round(size / 1024)} KB; the limit is ${FILE_LIMITS.fileBytes / 1024}`] : [];
  if (!ALLOWED_NAMES.test(name)) return [`${name} is not a file a daily design may have`];
  if (name.endsWith(".tsx")) return [...tooBig, ...checkCode(name, text)];
  if (name.endsWith(".css")) return [...tooBig, ...checkCss(text, id)];
  return [...tooBig, ...jsonProblems(name, text, id)];
}

/** Everything wrong with a day's folder, given its files by name. Empty means fine. */
export function checkFolder(files: Readonly<Record<string, string>>, id: string): string[] {
  const names = Object.keys(files);
  return [
    ...REQUIRED_NAMES.filter((name) => !names.includes(name)).map((name) => `${name} is missing`),
    ...(names.length > FILE_LIMITS.files ? [`${names.length} files; the limit is ${FILE_LIMITS.files}`] : []),
    ...names.flatMap((name) => fileProblems(name, files[name], id)),
  ];
}
