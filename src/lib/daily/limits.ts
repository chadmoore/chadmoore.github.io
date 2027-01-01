/** Numbers the daily design checks share. */

/** Where designs live, as git writes paths on every system. */
export const DAILY_DIR_POSIX = "src/daily";

export const FILE_LIMITS = {
  files: 9,
  fileBytes: 48 * 1024,
};

/** How many days back a design has to differ from. */
export const RECENT_DAYS = 14;

/** The built homepage, styles included, may not weigh more than this. */
export const MAX_PAGE_BYTES = 320 * 1024;
