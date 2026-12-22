/**
 * @jest-environment node
 */
import { describe, expect, it } from '@jest/globals';
import { createTranslator } from 'next-intl';

import {
  PlanTermConcept,
  SiteGeneralContentActionTaskTerm,
  SiteGeneralContentIndicatorTerm,
} from '@/common/__generated__/graphql';
import {
  TERM_ARGUMENT_RE,
  TERM_ATTRIBUTE_ARGUMENT_RE,
  type TermSource,
  capitalizeFirst,
  createTermTranslator,
  getTermArguments,
  startsSentence,
} from '@/common/terms';

function term(concept: PlanTermConcept, sg: string, pl: string, attributes = {}) {
  return {
    concept,
    forms: [
      { name: 'sg', value: sg },
      { name: 'pl', value: pl },
    ],
    attributes: Object.entries(attributes).map(([name, value]) => ({ name, value: String(value) })),
  };
}

const plan: TermSource = {
  terms: [
    term(PlanTermConcept.Action, 'hiilineutraali tavoite', 'hiilineutraalit tavoitteet'),
    term(PlanTermConcept.ActionTask, 'task', 'tasks'),
    term(PlanTermConcept.Indicator, 'KPI', 'KPIs'),
    term(PlanTermConcept.Organization, 'organization', 'organizations'),
  ],
  generalContent: {
    actionTaskTerm: SiteGeneralContentActionTaskTerm.Milestone,
    indicatorTerm: SiteGeneralContentIndicatorTerm.Indicator,
  },
};

const messages: Record<string, string> = {
  title: '{term}: {name}',
  count: '{termPl} ({count})',
  middle: 'Show {termPl} of this plan',
  sentences: 'Done. {term} is late.\n{termPl} too',
  both: 'Show {actionTermPl} of the selected {organizationTerm}',
  legacy: '{context, select, MILESTONE {Milestones} other {Tasks}}',
  gender: '{termGender, select, f {Neue} other {Neuer}} {term}',
};

const t = createTranslator({ locale: 'en', messages }) as (
  key: string,
  values?: Record<string, string | number | Date>
) => string;

describe('capitalizeFirst', () => {
  it('upper-cases only the first character', () => {
    expect(capitalizeFirst('hiilineutraali tavoite')).toBe('Hiilineutraali tavoite');
    expect(capitalizeFirst('KPI')).toBe('KPI');
    expect(capitalizeFirst('äkillinen')).toBe('Äkillinen');
    expect(capitalizeFirst('')).toBe('');
  });
});

describe('startsSentence', () => {
  it('follows the backend rule', () => {
    expect(startsSentence('')).toBe(true);
    expect(startsSentence('  ')).toBe(true);
    expect(startsSentence('<b>')).toBe(true);
    expect(startsSentence('Done. ')).toBe(true);
    expect(startsSentence('Done.\n')).toBe(true);
    expect(startsSentence('Really? <i>')).toBe(true);
    expect(startsSentence('Show ')).toBe(false);
    expect(startsSentence('e.g.')).toBe(false);
  });

  it('counts as whitespace what Python counts', () => {
    expect(startsSentence('Done.\u0085')).toBe(true);
    expect(startsSentence('Done.\u3000')).toBe(true);
    expect(startsSentence('Done.\uFEFF')).toBe(false);
    expect(startsSentence('\uFEFF')).toBe(false);
  });
});

describe('placeholders', () => {
  it('leaves text without placeholders alone', () => {
    const { fill } = getTermArguments(plan, PlanTermConcept.Action);
    expect(fill('Nothing here')).toBe('Nothing here');
  });

  it('skips markup before a form that starts a sentence', () => {
    const { values, fill } = getTermArguments(plan, PlanTermConcept.Indicator);
    expect(fill(`<b>${values.term}</b> and <i>${values.term}</i>`)).toBe(
      '<b>KPI</b> and <i>KPI</i>'
    );
    const { values: actionValues, fill: fillAction } = getTermArguments(
      plan,
      PlanTermConcept.Action
    );
    expect(fillAction(`<p>${actionValues.term}, <i>${actionValues.term}</i>`)).toBe(
      '<p>Hiilineutraali tavoite, <i>hiilineutraali tavoite</i>'
    );
  });

  it('leaves text that only looks like a placeholder alone', () => {
    const tAction = createTermTranslator(t, plan);
    const name = 'A \uE0000\uE001 B \uE000abc:7\uE001';
    expect(tAction('title', { name })).toBe(`Hiilineutraali tavoite: ${name}`);
  });
});

describe('getTermArguments', () => {
  it('passes every form of every concept, and the forms of the concept as term', () => {
    const { values } = getTermArguments(plan, PlanTermConcept.Indicator);
    expect(Object.keys(values).sort()).toEqual(
      [
        'actionTerm',
        'actionTermGender',
        'actionTermPl',
        'context',
        'indicatorTerm',
        'indicatorTermGender',
        'indicatorTermPl',
        'organizationTerm',
        'organizationTermGender',
        'organizationTermPl',
        'taskTerm',
        'taskTermGender',
        'taskTermPl',
        'term',
        'termGender',
        'termPl',
      ].sort()
    );
    expect(values.context).toBe('INDICATOR');
  });

  it('names further forms and attributes after their names', () => {
    const source: TermSource = {
      terms: [
        {
          ...term(PlanTermConcept.Action, 'Ziel', 'Ziele', { gender: 'n' }),
          forms: [
            { name: 'sg', value: 'Ziel' },
            { name: 'pl', value: 'Ziele' },
            { name: 'pl.weak', value: 'Ziele' },
          ],
        },
      ],
    };
    const { values } = getTermArguments(source, PlanTermConcept.Action);
    expect(values).toHaveProperty('termPlWeak');
    expect(values).toHaveProperty('actionTermPlWeak');
    expect(values.termGender).toBe('n');
    for (const name of Object.keys(values).filter((name) => name !== 'context')) {
      expect(name).toMatch(TERM_ARGUMENT_RE);
    }
    // Only attributes may be selected on (see the locale catalog test)
    expect('termGender').toMatch(TERM_ATTRIBUTE_ARGUMENT_RE);
    expect('actionTermGender').toMatch(TERM_ATTRIBUTE_ARGUMENT_RE);
    for (const form of ['term', 'termPl', 'termPlWeak', 'actionTermPlWeak']) {
      expect(form).not.toMatch(TERM_ATTRIBUTE_ARGUMENT_RE);
    }
  });

  it('gives the legacy context of the preset, except for actions', () => {
    expect(getTermArguments(plan, PlanTermConcept.Action).values).not.toHaveProperty('context');
    expect(getTermArguments(plan, PlanTermConcept.ActionTask).values.context).toBe('MILESTONE');
    const taskPlan = { ...plan, generalContent: { actionTaskTerm: 'TASK' } };
    expect(getTermArguments(taskPlan, PlanTermConcept.ActionTask).values.context).toBe('');
    expect(getTermArguments(plan, PlanTermConcept.Organization).values.context).toBe('');
  });
});

describe('createTermTranslator', () => {
  const tAction = createTermTranslator(t, plan);

  it('upper-cases a form that starts a sentence', () => {
    expect(tAction('title', { name: 'Foo' })).toBe('Hiilineutraali tavoite: Foo');
    expect(tAction('count', { count: 3 })).toBe('Hiilineutraalit tavoitteet (3)');
    expect(tAction('sentences')).toBe(
      'Done. Hiilineutraali tavoite is late.\nHiilineutraalit tavoitteet too'
    );
  });

  it('leaves forms in mid-sentence as entered', () => {
    expect(tAction('middle')).toBe('Show hiilineutraalit tavoitteet of this plan');
    expect(createTermTranslator(t, plan, { concept: PlanTermConcept.Indicator })('middle')).toBe(
      'Show KPIs of this plan'
    );
  });

  it('passes the forms of all concepts', () => {
    expect(tAction('both')).toBe('Show hiilineutraalit tavoitteet of the selected organization');
  });

  it('still selects the legacy preset variants', () => {
    const concept = PlanTermConcept.ActionTask;
    expect(createTermTranslator(t, plan, { concept })('legacy')).toBe('Milestones');
    const presets = { actionTaskTerm: SiteGeneralContentActionTaskTerm.Task };
    expect(createTermTranslator(t, plan, { concept, presets })('legacy')).toBe('Tasks');
  });

  it('lets the caller override arguments', () => {
    expect(tAction('title', { name: 'Foo', term: 'Custom' })).toBe('Custom: Foo');
  });

  it('passes attributes for selects', () => {
    const source: TermSource = {
      terms: [term(PlanTermConcept.Action, 'Maßnahme', 'Maßnahmen', { gender: 'f' })],
    };
    expect(createTermTranslator(t, source)('gender')).toBe('Neue Maßnahme');
  });

  it('takes the other branch for an attribute the term does not have', () => {
    expect(createTermTranslator(t, plan)('gender')).toBe('Neuer hiilineutraali tavoite');
  });

  it('falls back to the default terms when the plan has none', () => {
    expect(createTermTranslator(t, {})('title', { name: 'Foo' })).toBe('Action: Foo');
  });
});
