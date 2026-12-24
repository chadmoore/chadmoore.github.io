/**
 * Browser entry for /archive/_media/drift.js (bundled by
 * scripts/archive-design.ts). Not imported by the app.
 */
import { bootArchiveDrift } from "./archiveDrift";

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => bootArchiveDrift(document, location.search));
} else {
  bootArchiveDrift(document, location.search);
}
