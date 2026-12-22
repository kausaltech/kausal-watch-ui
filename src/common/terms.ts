/**
 * Plan terminology: the words a plan uses for "action", "task", "indicator" and "organization".
 *
 * A plan's term for a concept is a set of named forms per language (`sg` = singular, `pl` =
 * plural; a language may get more later), fetched with the plan context query. Messages refer to
 * the forms through ICU arguments, which the term translator always passes for every form:
 *
 * - `{term}`, `{termPl}`: the forms of the concept the translator is for;
 * - `{actionTerm}`, `{actionTermPl}`, `{taskTerm}`, `{indicatorTerm}`, `{organizationTermPl}`, ...:
 *   the forms of every concept, for messages that name more than one;
 * - a further form `pl.weak` would be `{termPlWeak}`, an attribute `gender` `{termGender}`, so a
 *   translator can use them without a code change.
 *
 * Forms come in mid-sentence case. A form that starts a sentence is upper-cased (first character
 * only, as in the backend's `content.terms`), so "{term}: {name}" gives "Strategy: Foo".
 *
 * For the task, indicator and organization concepts, the translator also still passes `context` (the
 * plan's preset, e.g. `MILESTONE`), as their messages have hand-written `{context, select, ...}`
 * variants; those go away as the messages are rewritten to use the forms. The messages about actions
 * have been rewritten, and an action translator passes no `context`.
 *
 * Term forms must not be cached past a request: fetch them only in the server-rendered plan
 * context query, never in `PlansByHostname` or a client-side cache-first query.
 *
 * In components, use `useTermTranslations()` (`src/common/hooks/use-term-translations.ts`); in
 * server code, wrap the result of `getTranslations()` with `createTermTranslator()`.
 *
 * See kausaltech/kausal-specifications#22 for the design.
 */
import * as Sentry from '@sentry/nextjs';
import type { TranslationValues } from 'next-intl';

import {
  PlanTermConcept,
  SiteGeneralContentActionTaskTerm,
  SiteGeneralContentIndicatorTerm,
} from './__generated__/graphql';

export { PlanTermConcept };

type NamedValue = { name: string; value: string };
type TermFormsAndAttributes = { forms: readonly NamedValue[]; attributes: readonly NamedValue[] };

/** A plan's presets (`generalContent.actionTaskTerm` etc.), which select the legacy message variants. */
export type TermPresets = {
  actionTaskTerm?: string | null;
  indicatorTerm?: string | null;
  organizationTerm?: string | null;
};

/** The parts of a plan the term translator reads. */
export type TermSource = {
  /** As fetched by the `PlanTerms` fragment */
  terms?: readonly (TermFormsAndAttributes & { concept: PlanTermConcept })[] | null;
  generalContent?: TermPresets | null;
};

const SINGULAR = 'sg';

/**
 * Matches the names of the ICU arguments the term translator passes for forms and attributes
 * (`term`, `termPl`, `actionTermPl`, `indicatorTermGender`, ...). Translations may use any of
 * them, also ones the English source does not use.
 */
/**
 * The attributes a term can have (the backend's `ATTRIBUTES`, for any language). Every one is
 * passed to every message, empty if the term does not have it, so that a translation can select
 * on it (`{termGender, select, f {...} other {...}}`) and gets the `other` branch for a term
 * without it. Add an attribute here when the backend gets one.
 */
const TERM_ATTRIBUTES = ['gender'];

/** Matches the term arguments that are attributes (selected on), not forms (shown). */
export const TERM_ATTRIBUTE_ARGUMENT_RE = new RegExp(
  `^(term|actionTerm|taskTerm|indicatorTerm|organizationTerm)(${TERM_ATTRIBUTES.map(argumentSuffix).join('|')})$`
);

export const TERM_ARGUMENT_RE =
  /^(term|actionTerm|taskTerm|indicatorTerm|organizationTerm)([A-Z][A-Za-z]*)?$/;

const CONCEPT_ARGUMENT_PREFIX: Record<PlanTermConcept, string> = {
  [PlanTermConcept.Action]: 'action',
  [PlanTermConcept.ActionTask]: 'task',
  [PlanTermConcept.Indicator]: 'indicator',
  [PlanTermConcept.Organization]: 'organization',
};

// Used only if the plan has no term for a concept, which the backend never does.
const FALLBACK_FORMS: Record<PlanTermConcept, Record<string, string>> = {
  [PlanTermConcept.Action]: { sg: 'action', pl: 'actions' },
  [PlanTermConcept.ActionTask]: { sg: 'task', pl: 'tasks' },
  [PlanTermConcept.Indicator]: { sg: 'indicator', pl: 'indicators' },
  [PlanTermConcept.Organization]: { sg: 'organization', pl: 'organizations' },
};

/**
 * The suffix of the ICU argument for a form or attribute name: `sg` -> '', `pl` -> 'Pl',
 * `pl.weak` -> 'PlWeak', `gender` -> 'Gender'.
 */
function argumentSuffix(name: string) {
  if (name === SINGULAR) return '';
  return name
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/** Upper-case the first character and leave the rest as entered ('KPI', 'hiilineutraali tavoite'). */
export function capitalizeFirst(value: string) {
  const first = value.codePointAt(0);
  if (first === undefined) return value;
  const firstChar = String.fromCodePoint(first);
  return firstChar.toUpperCase() + value.slice(firstChar.length);
}

// What may come right before a form that starts a sentence: nothing but whitespace and markup
// since the start of the message, the last line break, or sentence-ending punctuation and a
// space. The same rule as `_SENTENCE_START_RE` in the backend's `content/terms.py`. JavaScript's
// `\s` is not the same set as Python's, so the whitespace class lists Python's explicitly.
const WS =
  '\\t\\n\\v\\f\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const SENTENCE_START_RE = new RegExp(`(?:^|\\n|[.!?][${WS}])(?:[${WS}]|<[^>]*>)*$`);

export function startsSentence(textBefore: string) {
  return SENTENCE_START_RE.test(textBefore);
}

// Forms are passed to the message formatter as placeholders from the Unicode private use area
// and filled in afterwards, when it is known where in the sentence each one ended up. Each set of
// placeholders has a random token, so that text from elsewhere (an action name) cannot be taken
// for one.
const PLACEHOLDER_START = '\uE000';
const PLACEHOLDER_END = '\uE001';

/** A set of form placeholders: `add` returns the placeholder for a form, `fill` puts the forms in. */
export function createTermPlaceholders() {
  const token = Math.random().toString(36).slice(2, 10);
  const forms: string[] = [];
  const re = new RegExp(`${PLACEHOLDER_START}${token}:(\\d+)${PLACEHOLDER_END}`, 'g');
  return {
    add: (form: string) => {
      forms.push(form);
      return `${PLACEHOLDER_START}${token}:${forms.length - 1}${PLACEHOLDER_END}`;
    },
    /** Replace the placeholders in a formatted message, upper-casing forms that start a sentence. */
    fill: (text: string) => {
      if (!text.includes(PLACEHOLDER_START)) return text;
      return text.replace(re, (match, index: string, offset: number) => {
        const value = forms[Number(index)];
        if (value === undefined) return match;
        return startsSentence(text.slice(0, offset)) ? capitalizeFirst(value) : value;
      });
    },
  };
}

function getTerm(source: TermSource, concept: PlanTermConcept): TermFormsAndAttributes {
  const term = source.terms?.find((t) => t.concept === concept);
  if (term) return term;
  if (source.terms) {
    Sentry.captureMessage('Plan has no term for a concept', {
      level: 'warning',
      extra: { concept, terms: source.terms },
    });
  }
  return {
    forms: Object.entries(FALLBACK_FORMS[concept]).map(([name, value]) => ({ name, value })),
    attributes: [],
  };
}

/**
 * The value of the legacy `context` argument, which selects a message's hand-written preset
 * variant (`{context, select, MILESTONE {...} other {...}}`). Undefined for actions, whose messages
 * have no such variants.
 */
export function getLegacyTermContext(
  presets: TermPresets | null | undefined,
  concept: PlanTermConcept
) {
  switch (concept) {
    case PlanTermConcept.Action:
      return undefined;
    case PlanTermConcept.ActionTask: {
      const preset = presets?.actionTaskTerm;
      return preset === SiteGeneralContentActionTaskTerm.Task ? '' : (preset ?? '');
    }
    case PlanTermConcept.Indicator:
      return presets?.indicatorTerm || SiteGeneralContentIndicatorTerm.Indicator;
    case PlanTermConcept.Organization:
      return presets?.organizationTerm ?? '';
  }
}

/**
 * The ICU arguments for a plan's terms: every form of every concept, the forms of `concept` again
 * as `term`, `termPl`, ..., and the legacy `context` for the concepts that still have it. Forms are given as placeholders; `fill`
 * puts them into the formatted message.
 */
export function getTermArguments(
  source: TermSource,
  concept: PlanTermConcept,
  presets: TermPresets | null | undefined = source.generalContent
) {
  const values: Record<string, string> = {};
  const placeholders = createTermPlaceholders();
  for (const each of Object.values(PlanTermConcept)) {
    const prefixes = [`${CONCEPT_ARGUMENT_PREFIX[each]}Term`];
    if (each === concept) prefixes.push('term');
    const term = getTerm(source, each);
    for (const form of term.forms) {
      const value = placeholders.add(form.value);
      for (const prefix of prefixes) values[`${prefix}${argumentSuffix(form.name)}`] = value;
    }
    // Attributes are passed as they are: they select message variants, they are not shown
    for (const name of TERM_ATTRIBUTES) {
      for (const prefix of prefixes) values[`${prefix}${argumentSuffix(name)}`] = '';
    }
    for (const attribute of term.attributes) {
      for (const prefix of prefixes) {
        values[`${prefix}${argumentSuffix(attribute.name)}`] = attribute.value;
      }
    }
  }
  const context = getLegacyTermContext(presets, concept);
  if (context !== undefined) values.context = context;
  return { values, fill: placeholders.fill };
}

type BaseTranslator = (key: string, values?: TranslationValues) => string;

/** Like next-intl's `t()`, with the plan's terms passed to every message. */
export type TermTranslator<K extends string = string> = (
  key: K,
  values?: TranslationValues
) => string;

export type TermTranslatorOptions = {
  /** The concept whose forms are `{term}`, `{termPl}`, ... Default: action. */
  concept?: PlanTermConcept;
  /**
   * Whose presets select the legacy message variants, if not those of `source`: the tasks of an
   * action from a related plan show that plan's preset, but the current plan's forms (only the
   * current plan's terms are fetched). No effect for the action concept.
   */
  presets?: TermPresets | null;
};

/**
 * Wrap a next-intl translation function so that every message gets the plan's terms (see the
 * module documentation). Values passed by the caller take precedence.
 */
export function createTermTranslator<T extends BaseTranslator>(
  t: T,
  source: TermSource,
  options: TermTranslatorOptions = {}
): TermTranslator<Parameters<T>[0]> {
  const concept = options.concept ?? PlanTermConcept.Action;
  const presets = options.presets !== undefined ? options.presets : source.generalContent;
  const { values: termValues, fill } = getTermArguments(source, concept, presets);
  return (key, values) => fill(t(key, { ...termValues, ...values }));
}
