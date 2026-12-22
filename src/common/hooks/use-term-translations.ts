import { useMemo } from 'react';

import { useTranslations } from 'next-intl';

import { PlanTermConcept, type TermPresets, createTermTranslator } from '@/common/terms';
import { usePlan } from '@/context/plan';

/**
 * Like next-intl's `useTranslations()`, with the current plan's terms passed to every message
 * (see `src/common/terms.ts`). `{term}`, `{termPl}`, ... are the forms of `concept`.
 *
 * `presets` selects the legacy `{context, select, ...}` message variants for another plan's
 * presets, e.g. those of the related plan an action belongs to. Messages about actions have no such
 * variants, so it has no effect for the action concept.
 */
export function useTermTranslations(
  concept: PlanTermConcept = PlanTermConcept.Action,
  presets?: TermPresets | null
) {
  const t = useTranslations();
  const plan = usePlan();
  return useMemo(
    () => createTermTranslator(t, plan, { concept, presets }),
    [t, plan, concept, presets]
  );
}
