/*
 * `#` tag suggestions while typing (legacy updateTagSuggest, index.html L:4839).
 * Pure helpers so the rules are testable without a DOM.
 *
 * Trigger: a `#` at the start or after whitespace/punctuation, followed by the text up to the caret.
 * List: up to 20 existing tag paths containing the query (already zh-CN sorted by allTagPaths),
 * plus "创建 #<q>" when no path equals the query. The page adds "打开标签库 →" itself.
 */
import { normalizeTagPath } from '../../domain/shared';

const TRIGGER = /(?:^|[\s，。！？；：、,.!?;:])#([^\s#]*)$/;
export const TAG_SUGGEST_MAX = 20;

export interface TagQuery { query: string; from: number }
export interface TagChoice { path: string; label: string; create: boolean }

/** The open `#…` token right before the caret, or null. `from` = index of the `#`. */
export function tagQueryAt(text: string, caret: number): TagQuery | null {
  const before = String(text || '').slice(0, caret);
  const m = TRIGGER.exec(before);
  if (!m) return null;
  return { query: m[1], from: caret - m[1].length - 1 };
}

export function tagChoices(paths: string[], rawQuery: string): TagChoice[] {
  const q = normalizeTagPath(rawQuery);
  const hits = paths.filter((p) => !q || p.includes(q)).slice(0, TAG_SUGGEST_MAX);
  const out: TagChoice[] = hits.map((p) => ({ path: p, label: '#' + p, create: false }));
  if (q && !hits.includes(q)) out.push({ path: q, label: '创建 #' + q, create: true });
  return out;
}

/** Replace `#query` (from `from` to the caret) with `#path ` and return the new text + caret. */
export function applyTagChoice(text: string, caret: number, from: number, path: string): { text: string; caret: number } {
  const insert = '#' + path + ' ';
  const rest = text.slice(caret).replace(/^ /, '');
  return { text: text.slice(0, from) + insert + rest, caret: from + insert.length };
}
