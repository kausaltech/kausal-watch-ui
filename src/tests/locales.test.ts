/**
 * @jest-environment node
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@jest/globals';

import { TERM_ARGUMENT_RE, TERM_ATTRIBUTE_ARGUMENT_RE } from '@/common/terms';
import { DEFAULT_LOCALE, LOCALE_FILES } from '@/config/i18n.fallbacks';

/*
 * Guards for the message catalogs in `locales/`, which translators edit in Weblate.
 *
 * - The files of a locale are merged into one flat namespace (see `src/config/i18n.ts`), later
 *   files winning, so a key defined in two files silently shadows the other one.
 * - A translator who translates an ICU `select` keyword (e.g. `STRATEGY` -> `STRATEGIA`) breaks
 *   the variant without any error at runtime: the message then always shows the `other` branch.
 * - Plan term arguments (`{term}`, `{termPl}`, `{termGender}`, ...; see `src/common/terms.ts`) are
 *   passed to every message rendered with the term translator, so a translation of such a message
 *   may use them even where the English source does not, and select on a term attribute with
 *   keywords of its own. A message counts as one if its source depends on the plan's terms (uses
 *   a term argument or selects on the preset `context`), or if it is listed in
 *   `TERM_MESSAGES_WITHOUT_TERM_IN_SOURCE`; others are rendered with plain `t()`.
 * - Messages about actions use the term forms, not variants for the presets (`STRATEGY`,
 *   `CASE_STUDY`): the action term translator passes no `context`, so a select on it would fail.
 */

const LOCALES_DIR = path.join(process.cwd(), 'locales');

/**
 * Messages rendered with the term translator whose English source does without the term, which
 * other languages may name. Check that the call site uses `useTermTranslations()` or
 * `createTermTranslator()` before adding one.
 */
const TERM_MESSAGES_WITHOUT_TERM_IN_SOURCE = new Set([
  'action-name-title',
  'action-next',
  'action-previous',
  'action-what-effect-this-has',
  'pledge-view-action',
]);

type Messages = Record<string, string>;

function readMessages(locale: string, file: string): Messages | null {
  const filePath = path.join(LOCALES_DIR, locale, `${file}.json`);
  if (!existsSync(filePath)) return null;
  return JSON.parse(readFileSync(filePath, 'utf-8')) as Messages;
}

const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const ARGUMENT_TYPES = new Set(['number', 'date', 'time', 'select', 'plural', 'selectordinal']);
const PLURAL_KEYWORD = /^(zero|one|two|few|many|other|=\d+)$/;

type ScannedMessage = {
  /** Names of all arguments, e.g. `count` */
  args: Set<string>;
  /** Keywords of every `select`, by argument name (selects on one argument are merged) */
  selects: Map<string, Set<string>>;
  /** The types (`number`, `plural`, `select`, ...) each argument is used with, if any */
  formatted: Map<string, Set<string>>;
  /** Arguments used without a type, i.e. interpolated as they are */
  plain: Set<string>;
};

/**
 * The arguments and `select` keywords of an ICU message. Throws on unbalanced braces,
 * unknown argument types and unknown plural keywords (e.g. translated ones).
 *
 * A minimal scanner rather than a full ICU parser: it follows ICU apostrophe quoting and
 * descends into the branches of `select`, `plural` and `selectordinal`, which is all the
 * catalogs use.
 */
function scanMessage(message: string): ScannedMessage {
  const args = new Set<string>();
  const selects = new Map<string, Set<string>>();
  const formatted = new Map<string, Set<string>>();
  const plain = new Set<string>();
  let pos = 0;

  const fail = (reason: string): never => {
    throw new Error(`${reason} at position ${pos} in ${JSON.stringify(message)}`);
  };

  // Skips literal text up to the next unquoted `{` or `}`; returns that character or '' at end.
  function skipText(): string {
    while (pos < message.length) {
      const ch = message[pos];
      if (ch === "'") {
        const next = message[pos + 1];
        if (next === "'") {
          pos += 2;
        } else if (next === '{' || next === '}' || next === '#' || next === '|') {
          const end = message.indexOf("'", pos + 1);
          pos = end === -1 ? message.length : end + 1;
        } else {
          pos += 1;
        }
      } else if (ch === '{' || ch === '}') {
        return ch;
      } else {
        pos += 1;
      }
    }
    return '';
  }

  function skipSpace() {
    while (pos < message.length && /\s/.test(message[pos])) pos += 1;
  }

  // Parses message text until an unmatched `}` (consumed) or the end of the message.
  function parseMessage(nested: boolean) {
    for (;;) {
      const ch = skipText();
      if (ch === '') {
        if (nested) fail('Missing "}"');
        return;
      }
      pos += 1;
      if (ch === '}') {
        if (!nested) fail('Unmatched "}"');
        return;
      }
      parseArgument();
    }
  }

  // Parses an argument after its `{`, up to and including its closing `}`.
  function parseArgument() {
    const close = message.slice(pos).search(/[,}]/);
    if (close === -1) fail('Unterminated argument');
    const name = message.slice(pos, pos + close).trim();
    args.add(name);
    pos += close;
    if (message[pos] === '}') {
      plain.add(name);
      pos += 1;
      return;
    }
    pos += 1; // ','
    const typeMatch = /^\s*([^\s,}]+)\s*/.exec(message.slice(pos));
    if (!typeMatch) fail('Missing argument type');
    const type = typeMatch![1];
    if (!ARGUMENT_TYPES.has(type)) fail(`Unknown argument type "${type}"`);
    formatted.set(name, (formatted.get(name) ?? new Set<string>()).add(type));
    pos += typeMatch![0].length;
    if (type !== 'select' && type !== 'plural' && type !== 'selectordinal') {
      // A simple argument with a style, e.g. `{n, number, percent}`: skip to its end.
      const end = message.indexOf('}', pos);
      if (end === -1) fail('Unterminated argument');
      pos = end + 1;
      return;
    }
    if (message[pos] !== ',') fail('Missing "," after argument type');
    pos += 1;
    const keywords = type === 'select' ? (selects.get(name) ?? new Set<string>()) : null;
    if (keywords) selects.set(name, keywords);
    // ICU rejects the whole message if any one select or plural lacks `other`
    const ownKeywords = new Set<string>();
    for (;;) {
      skipSpace();
      if (message[pos] === '}') {
        if (!ownKeywords.has('other')) fail(`${type} on {${name}} has no "other" branch`);
        pos += 1;
        return;
      }
      const keywordMatch = /^(offset:\s*\d+|[^\s{}]+)\s*/.exec(message.slice(pos));
      if (!keywordMatch) fail('Missing branch keyword');
      pos += keywordMatch![0].length;
      if (keywordMatch![1].startsWith('offset:')) continue;
      const keyword = keywordMatch![1];
      if (type !== 'select' && !PLURAL_KEYWORD.test(keyword)) {
        fail(`Unknown ${type} keyword "${keyword}"`);
      }
      if (message[pos] !== '{') fail('Missing branch');
      pos += 1;
      if (ownKeywords.has(keyword)) fail(`Duplicate ${type} keyword "${keyword}"`);
      keywords?.add(keyword);
      ownKeywords.add(keyword);
      parseMessage(true);
    }
  }

  parseMessage(false);
  return { args, selects, formatted, plain };
}

describe('scanMessage', () => {
  it('collects arguments and select keywords, including nested ones', () => {
    const { args, selects } = scanMessage(
      "Plus {count} '{'x'}' {context, select, A {{count, plural, =1 {a} other {as}}} other {o}}"
    );
    expect([...args]).toEqual(['count', 'context']);
    expect([...selects.keys()]).toEqual(['context']);
    expect([...selects.get('context')!]).toEqual(['A', 'other']);
  });

  it('collects formatted arguments', () => {
    const { formatted } = scanMessage(
      '{name} {count, number} {termPl, plural, other {#}} {count, plural, other {#}}'
    );
    expect([...formatted.keys()]).toEqual(['count', 'termPl']);
    expect([...formatted.get('count')!]).toEqual(['number', 'plural']);
  });

  it('rejects a select or plural without "other", also next to a valid one', () => {
    expect(() => scanMessage('{g, select, f {a} other {b}} {g, select, f {c}}')).toThrow();
    expect(() => scanMessage('{count, plural, one {a}}')).toThrow();
  });

  it('rejects duplicate branches', () => {
    expect(() => scanMessage('{g, select, f {a} f {b} other {c}}')).toThrow();
  });

  it('collects arguments used without a type', () => {
    const { plain } = scanMessage('{a} {b, select, other {{c}}}');
    expect([...plain]).toEqual(['a', 'c']);
  });

  it('rejects unbalanced braces', () => {
    expect(() => scanMessage('{context, select, other {x}')).toThrow();
    expect(() => scanMessage('x}')).toThrow();
  });

  it('rejects translated argument types and plural keywords', () => {
    expect(() => scanMessage('{count, monikko, one {a} other {b}}')).toThrow();
    expect(() => scanMessage('{count, plural, one {a} muut {b}}')).toThrow();
  });
});

describe('locale catalogs', () => {
  it.each(locales)('%s: no key is defined in more than one file', (locale) => {
    const filesByKey = new Map<string, string[]>();
    for (const file of LOCALE_FILES) {
      for (const key of Object.keys(readMessages(locale, file) ?? {})) {
        filesByKey.set(key, [...(filesByKey.get(key) ?? []), file]);
      }
    }
    const duplicates = [...filesByKey].filter(([, files]) => files.length > 1);
    expect(Object.fromEntries(duplicates)).toEqual({});
  });

  it.each(locales)('%s: no message has variants for the action presets', (locale) => {
    const withVariants = LOCALE_FILES.flatMap((file) =>
      Object.entries(readMessages(locale, file) ?? {})
        .filter(([, message]) => /\b(STRATEGY|CASE_STUDY)\s*\{/.test(message))
        .map(([key]) => `${file}.json "${key}"`)
    );
    expect(withVariants).toEqual([]);
  });

  it.each(locales)('%s: arguments and select keywords match the English source', (locale) => {
    const problems: string[] = [];
    for (const file of LOCALE_FILES) {
      const source = readMessages(DEFAULT_LOCALE, file) ?? {};
      const translations = readMessages(locale, file) ?? {};
      for (const [key, translation] of Object.entries(translations)) {
        let translated: ScannedMessage;
        try {
          translated = scanMessage(translation);
        } catch (error) {
          problems.push(`${file}.json "${key}": ${(error as Error).message}`);
          continue;
        }
        if (!(key in source)) continue;
        const scannedSource = scanMessage(source[key]);
        const usesTerms =
          TERM_MESSAGES_WITHOUT_TERM_IN_SOURCE.has(key) ||
          [...scannedSource.args].some((arg) => arg === 'context' || TERM_ARGUMENT_RE.test(arg));
        const isAllowedTermArg = (arg: string) => usesTerms && TERM_ARGUMENT_RE.test(arg);
        const unknownArgs = [...translated.args].filter(
          (arg) => !scannedSource.args.has(arg) && !isAllowedTermArg(arg)
        );
        if (unknownArgs.length) {
          problems.push(`${file}.json "${key}": unknown arguments ${unknownArgs.join(', ')}`);
        }
        // A term form arrives as a placeholder text: a select on it always takes the `other`
        // branch, and number or plural formatting gives NaN. Only attributes are selected on.
        for (const [arg, types] of translated.formatted) {
          if (!TERM_ARGUMENT_RE.test(arg)) continue;
          if (!TERM_ATTRIBUTE_ARGUMENT_RE.test(arg)) {
            problems.push(`${file}.json "${key}": the term form {${arg}} must not have a type`);
          } else if ([...types].some((type) => type !== 'select')) {
            problems.push(`${file}.json "${key}": the term attribute {${arg}} is only for select`);
          }
        }
        for (const arg of translated.plain) {
          if (TERM_ATTRIBUTE_ARGUMENT_RE.test(arg)) {
            problems.push(`${file}.json "${key}": the term attribute {${arg}} is only for select`);
          }
        }
        for (const [arg, keywords] of translated.selects) {
          // A term attribute's values are not known here; any keyword may be right
          if (isAllowedTermArg(arg)) continue;
          const allowed = scannedSource.selects.get(arg);
          if (!allowed) {
            problems.push(`${file}.json "${key}": select on {${arg}}, which the source lacks`);
            continue;
          }
          const unknown = [...keywords].filter((keyword) => !allowed.has(keyword));
          if (unknown.length) {
            problems.push(
              `${file}.json "${key}": unknown keywords ${unknown.join(', ')} for {${arg}}` +
                ` (source has ${[...allowed].join(', ')})`
            );
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
