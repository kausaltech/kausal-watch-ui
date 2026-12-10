/**
 * @jest-environment node
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@jest/globals';

import { DEFAULT_LOCALE, LOCALE_FILES } from '@/config/i18n.fallbacks';

/*
 * Guards for the message catalogs in `locales/`, which translators edit in Weblate.
 *
 * - The files of a locale are merged into one flat namespace (see `src/config/i18n.ts`), later
 *   files winning, so a key defined in two files silently shadows the other one.
 * - A translator who translates an ICU `select` keyword (e.g. `STRATEGY` -> `STRATEGIA`) breaks
 *   the variant without any error at runtime: the message then always shows the `other` branch.
 */

const LOCALES_DIR = path.join(process.cwd(), 'locales');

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
      pos += 1;
      return;
    }
    pos += 1; // ','
    const typeMatch = /^\s*([^\s,}]+)\s*/.exec(message.slice(pos));
    if (!typeMatch) fail('Missing argument type');
    const type = typeMatch![1];
    if (!ARGUMENT_TYPES.has(type)) fail(`Unknown argument type "${type}"`);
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
    for (;;) {
      skipSpace();
      if (message[pos] === '}') {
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
      keywords?.add(keyword);
      parseMessage(true);
    }
  }

  parseMessage(false);
  return { args, selects };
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
        const unknownArgs = [...translated.args].filter((arg) => !scannedSource.args.has(arg));
        if (unknownArgs.length) {
          problems.push(`${file}.json "${key}": unknown arguments ${unknownArgs.join(', ')}`);
        }
        for (const [arg, keywords] of translated.selects) {
          const allowed = scannedSource.selects.get(arg);
          if (!allowed) {
            problems.push(`${file}.json "${key}": select on {${arg}}, which the source lacks`);
            continue;
          }
          if (!keywords.has('other')) {
            problems.push(`${file}.json "${key}": select on {${arg}} has no "other" branch`);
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
