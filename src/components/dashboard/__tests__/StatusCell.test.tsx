import { screen } from '@testing-library/react';

import {
  ActionStatusSummaryIdentifier,
  type PlanContextFragment,
  Sentiment,
} from '@/common/__generated__/graphql';
import type { TFunction } from '@/common/i18n';
import PlanContext from '@/context/plan';
import { render } from '@/tests/test-utils';
import { COLUMN_CONFIG } from '../dashboard.constants';
import type { ActionListAction } from '../dashboard.types';

const t = ((key: string) => key) as unknown as TFunction;

const hostPlan = {
  id: '1',
  name: 'Host plan',
  generalContent: {
    actionTaskTerm: 'TASK',
    organizationTerm: 'ORGANIZATION',
  },
} as unknown as PlanContextFragment;

const mergedAction = (planId: string) =>
  ({
    id: '100',
    plan: { id: planId },
    mergedWith: { id: '101', identifier: '2', plan: { id: planId } },
    status: { id: '1', identifier: 'merged', name: 'Status name', color: 'grey050' },
    statusSummary: {
      identifier: ActionStatusSummaryIdentifier.Merged,
      label: 'Merged',
      isActive: false,
      isCompleted: false,
      sentiment: Sentiment.Neutral,
    },
  }) as unknown as ActionListAction;

function renderStatusCell(action: ActionListAction, tablePlan: PlanContextFragment) {
  const cell = COLUMN_CONFIG.StatusColumnBlock.renderCell(t, action, tablePlan, null);
  render(<PlanContext.Provider value={hostPlan}>{cell}</PlanContext.Provider>);
}

describe('StatusColumnBlock cell', () => {
  it('shows the merged status for a merged action', () => {
    renderStatusCell(mergedAction('1'), hostPlan);
    expect(screen.getByText('Merged')).toBeInTheDocument();
  });

  it('shows it in a table of another plan, whose terms were not fetched', () => {
    // An organization page tab showing another plan
    const tabPlan = {
      id: '2',
      name: 'Other plan',
      generalContent: { organizationTerm: 'ORGANIZATION' },
    } as unknown as PlanContextFragment;
    renderStatusCell(mergedAction('2'), tabPlan);
    expect(screen.getByText('Merged')).toBeInTheDocument();
  });
});
