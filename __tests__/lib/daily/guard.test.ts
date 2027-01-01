/**
 * @jest-environment node
 */
/**
 * Tests for src/lib/daily/guard.ts
 */
import { checkCode, checkCss, checkFolder, outsideFiles } from "@/lib/daily/guard";

const ID = "2027-01-05";
const code = (text: string) => checkCode("Home.tsx", text);

describe("outsideFiles", () => {
  it("allows only the day's own files", () => {
    const own = [`src/daily/${ID}/Home.tsx`, `src/daily/${ID}/style.css`];
    const others = [
      "src/app/page.tsx",
      "package.json",
      ".github/workflows/deploy.yml",
      "src/daily/2027-01-04/Home.tsx",
      `src/daily/${ID}/nested/Home.tsx`,
      `src/daily/${ID}/run.sh`,
    ];
    expect(outsideFiles([...own, ...others], ID)).toEqual(others);
  });
});

describe("checkCode", () => {
  it("passes ordinary markup and drawing", () => {
    expect(
      code(`import { Link, words } from "@/components/daily/kit";
        import { Shield } from "lucide-react";
        import Art from "./Art";
        export default function Home() { return <main><h1>{words.name}</h1><Link href="/blog">All</Link><Shield /><Art /></main>; }`),
    ).toEqual([]);
  });

  it.each([
    ["another import", `import fs from "fs";`],
    ["a site module outside the kit", `import { x } from "@/lib/blog";`],
    ["a path out of the folder", `import x from "../2027-01-04/Art";`],
    ["a dynamic import", `const x = import("fs");`],
    ["require", `const fs = require("fs");`],
    ["the environment", `const x = process.env.GITHUB_TOKEN;`],
    ["network access", `fetch("/x");`],
    ["eval", `eval("1");`],
    ["a way to eval", `(() => {}).constructor("return 1")();`],
    ["a script tag", `const x = <script />;`],
    ["an iframe", `const x = <iframe />;`],
    ["a client directive", `"use client"; export const x = 1;`],
    ["raw HTML", `const x = <p dangerouslySetInnerHTML={{ __html: "" }} />;`],
    ["raw HTML by spreading", `const p = { dangerouslySetInnerHTML: { __html: "" } };`],
    ["an event handler", `const x = <button onClick={() => {}} />;`],
    ["an outside address", `const x = <a href="https://example.com">x</a>;`],
    ["animation that ignores reduced motion", `const x = <animate />;`],
  ])("refuses %s", (_what, text) => {
    expect(code(text)).not.toEqual([]);
  });

  it("doesn't mistake a property for the global of the same name", () => {
    expect(code(`const x = { process: 1 }; const y = x.process;`)).toEqual([]);
  });
});

describe("checkCss", () => {
  const scoped = `[data-daily="${ID}"] .a, :root[data-daily="${ID}"] { color: red; }`;

  it("passes styles scoped to the day, in media rules too", () => {
    const moving = `${scoped} [data-daily="${ID}"] .b { animation: daily-spin 3s; } @keyframes daily-spin { from { rotate: 0deg } to { rotate: 1turn } }
      @media (prefers-reduced-motion: reduce) { [data-daily="${ID}"] .b { animation: none; } }`;
    expect(checkCss(moving, ID)).toEqual([]);
  });

  it.each([
    ["an unscoped rule", "body { color: red }"],
    ["an unscoped second selector", `[data-daily="${ID}"] a, b { color: red }`],
    ["an unscoped rule inside a media rule", "@media print { body { color: red } }"],
    ["another day's rule", `[data-daily="2027-01-04"] a { color: red }`],
    ["an import", `@import "x.css";`],
    ["a font or picture from elsewhere", `[data-daily="${ID}"] a { background: url(/x.png) }`],
    ["an animation name that could clash", "@keyframes spin { from { rotate: 0deg } }"],
    ["motion that can't be switched off", `[data-daily="${ID}"] a { animation: daily-x 1s }`],
    ["a way out of the style tag", `[data-daily="${ID}"] a { content: "</style>" }`],
    ["an unclosed block", `[data-daily="${ID}"] a { color: red`],
  ])("refuses %s", (_what, css) => {
    expect(checkCss(css, ID)).not.toEqual([]);
  });
});

describe("checkFolder", () => {
  it("says what is missing and what doesn't belong", () => {
    const problems = checkFolder({ "Home.tsx": "export default 1;", "notes.txt": "x" }, ID).join(" ");
    for (const name of ["style.css is missing", "design.json is missing", "handoff.json is missing", "notes.txt"]) {
      expect(problems).toContain(name);
    }
  });
});
