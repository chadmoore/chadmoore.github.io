/**
 * Design archive — every generation the site has worn.
 *
 * The site grows a new design each day (src/lib/genome). Each deploy
 * freezes that day's homepage into /archive/<day> (scripts/archive-design.ts)
 * and records it in the archive's manifest, kept on the `design-archive`
 * branch. This page lists them, newest first, with today's look on top.
 *
 * Today's frozen copy is written just after this page is built, so today
 * is added from the live genome rather than read from the manifest.
 */
import type { Metadata } from "next";
import ArchiveCard from "@/components/ArchiveCard";
import { addEntry, entryFromGenome } from "@/lib/genome/archive";
import { readArchiveManifest } from "@/lib/genome/archiveManifest";
import { dayOf, getSiteGenome, siteBuildDate } from "@/lib/genome/siteGenome";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: `Design archive | ${siteConfig.name}`,
  description: "Every daily generation of this site's design, kept as it looked on the day.",
};

export default function ArchivePage() {
  const now = siteBuildDate();
  const today = entryFromGenome(getSiteGenome(now), dayOf(now));
  const entries = addEntry(readArchiveManifest(), today);
  const isToday = (e: (typeof entries)[number]) => e.day === today.day && e.id === today.id;

  return (
    <div className="max-w-5xl mx-auto px-6 py-16 md:py-24">
      <div className="mb-12 max-w-2xl">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Design archive</h1>
        <p className="text-muted mt-4">
          This site grows a new design every day from the date and its posts. Each one is kept here just as it
          looked on the day. {entries.length} {entries.length === 1 ? "design" : "designs"} kept so far.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry) => (
          <ArchiveCard key={entry.folder} entry={entry} isToday={isToday(entry)} />
        ))}
      </div>
    </div>
  );
}
