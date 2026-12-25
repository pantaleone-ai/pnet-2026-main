import { strToU8, zipSync } from "fflate";

import type { PackageFile } from "./types";

const FIXED_ZIP_DATE = new Date(1980, 0, 1, 0, 0, 0);

export function buildZip(files: PackageFile[]): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  for (const file of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    entries[file.path] = strToU8(file.content);
  }
  // ZIP stores local calendar fields. Constructing the date from local fields
  // keeps the archive bytes stable across timezones.
  return zipSync(entries, {
    level: 6,
    mtime: FIXED_ZIP_DATE,
  });
}
