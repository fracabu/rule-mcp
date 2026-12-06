/** @module scripts/fix/prose/targets.data - which files the pass reads, and which it must never touch */

/**
 * Every tracked text file, not only the ones a skill is written in.
 *
 * The narrow `*.js, *.mjs, *.md` list let British spelling sit undisturbed in
 * shell scripts, PowerShell, JSON and YAML for three phases. The house style is
 * the house style in every file that has prose in it.
 */
export const TRACKED = ["*.js", "*.mjs", "*.cjs", "*.ts", "*.mts", "*.md", "*.json", "*.yml", "*.yaml", "*.sh", "*.ps1", "*.html", "*.css", "*.txt", "*.toml"];

/**
 * The extensions this pass may read, derived from {@link TRACKED}.
 *
 * A glob is a promise about paths, not about content: `*` and a future edit that
 * widens one is how a rewriter ends up holding a `.png` or a `.gz` and writing
 * mojibake back over it. The pass filters on this set as well, so widening the
 * globs cannot make a binary readable, and a test fails when the two drift.
 */
export const TEXT_EXTENSIONS = new Set(TRACKED.map((glob) => glob.replace(/^\*\*/u, "").replace(/^\*/u, "")));

/**
 * Whether a path is a file this pass may read as text.
 *
 * @param {string} file
 * @returns {boolean}
 */
export function isTextPath(file) {
  const dot = file.lastIndexOf(".");

  return dot !== -1 && TEXT_EXTENSIONS.has(file.slice(dot));
}
/**
 * Files the pass must never touch.
 *
 * Fixtures are inputs, not prose: a corpus full of bad samples is the test.
 * Four more are load-bearing:
 *
 * - `_fingerprint.data.js` IS the British-to-American dictionary, so running the
 *   transformer over it rewrites the very words it exists to map;
 * - its test file IS the fixture that proves the mapping;
 * - `references/fingerprint.md` is the table that names the banned characters,
 *   and stripping them leaves a table that documents nothing;
 * - `wcag-data.js` is vendored from the W3C, where the criterion titles are
 *   normative text we are not entitled to respell.
 *
 * The paths are the current layout. The previous list still named `test/` and
 * `src/core/`, so every one of these protections had stopped applying.
 */
export const SKIP = [
  /(?:^|\/)__tests__\/fixtures\//,
  /^scripts\/__tests__\/fixtures\//,
  /^node_modules\//,
  /^pnpm-lock\.yaml$/,
  /^packages\/mcp\/core\/text\/_fingerprint\.data\.js$/,
  /^packages\/mcp\/core\/text\/fingerprint\/__tests__\//,
  /^packages\/mcp\/core\/text\/wcag-data\//,
  /^skills\/rule-process-ai\/references\/fingerprint\.md$/,
  // The wordlist of British-to-American pairs, and the tests that assert those
  // words are still flagged: respelling them is how the mapping loses its input.
  /^skills\/rule-process-ai\/references\/english\.md$/,
  /^packages\/mcp\/core\/text\/__tests__\/_english-(?:rules|surfaces)\.test\.mjs$/,
  /^packages\/mcp\/cli\/guard\/__tests__\/_write-more-branches\.test\.mjs$/,
  // Carries the exact line the protector cannot restore, on purpose.
  /^scripts\/__tests__\/docs\/prose-leak\.test\.mjs$/,
];

// --others --exclude-standard so a brand new file is checked too. Without it
