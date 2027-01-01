/**
 * Renders a daily design to daily-pictures/<id>/preview.html in a second
 * or two, without a full build or a server, so whoever is designing can
 * open it from disk and look.
 *
 * Run it through: npm run daily -- preview <id>
 *
 * With the built page at hand (daily-pictures/<id>/page.html, made by the
 * Daily preview workflow) it swaps the new homepage and styles into it,
 * so the header, footer and real fonts are there too. Without it, the
 * homepage is shown alone in system fonts.
 */
import fs from "fs";
import path from "path";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllPosts } from "@/lib/blog";
import { readDaily } from "@/lib/daily/read";
import { genomeCssVars } from "@/lib/genome/genome";
import { getSiteGenome } from "@/lib/genome/siteGenome";

const RECENT_POSTS = 3;

/** Puts a fresh homepage and its styles into a built page. */
export function swapIn(page: string, parts: { main: string; css: string; dayCss: string; vars: string }): string {
  return page
    .replace(/<style data-daily-css[^>]*>[\s\S]*?<\/style>/, () => "")
    .replace(/(<html\b[^>]*?) style="[^"]*"/, (_all, head: string) => {
      const fonts = /--font-[\w-]+:[^;"]+/g;
      const kept = (_all.match(fonts) ?? []).join(";");
      return `${head} style="${[kept, parts.vars].filter(Boolean).join(";")}"`;
    })
    .replace("</head>", () => `<style>${parts.css}</style><style data-daily-css>${parts.dayCss}</style></head>`)
    .replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/, (_all, open: string) => `${open}${parts.main}</main>`);
}

const bare = (id: string) =>
  `<!doctype html><html lang="en" data-species="daily" data-daily="${id}" data-scheme="auto" style=""><head><meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width"><title>${id}</title></head>` +
  `<body class="antialiased min-h-screen flex flex-col"><main class="flex-1 overflow-x-clip"></main></body></html>`;

async function main(id: string): Promise<void> {
  const folder = readDaily(id);
  if (!folder.ok) throw new Error(folder.problems.join("; "));
  const { default: Home } = await import(`../src/daily/${id}/Home`);
  const genome = getSiteGenome();
  const globals = path.join("src", "app", "globals.css");
  const { css } = await postcss([tailwind()]).process(fs.readFileSync(globals, "utf8"), { from: globals });

  const dir = path.join("daily-pictures", id);
  const built = path.join(dir, "page.html");
  const html = swapIn(fs.existsSync(built) ? fs.readFileSync(built, "utf8") : bare(id), {
    main: renderToStaticMarkup(<Home genome={genome} posts={getAllPosts().slice(0, RECENT_POSTS)} />),
    css,
    dayCss: folder.value.css,
    vars: Object.entries(genomeCssVars(genome))
      .map(([name, value]) => `${name}:${value}`)
      .join(";"),
  });
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "preview.html");
  fs.writeFileSync(file, html);
  console.log(`Wrote ${file}. Open it in a browser; run this again after each change.`);
}

const [id] = process.argv.slice(2);
if (id) {
  main(id).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
