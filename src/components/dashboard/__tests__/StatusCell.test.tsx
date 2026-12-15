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

// The plan the site belongs to, which calls its actions strategies
const hostPlan = {
  id: '1',
  name: 'Host plan',
  generalContent: {
    actionTerm: 'STRATEGY',
    actionTaskTerm: 'TASK',
    organizationTerm: 'ORGANIZATION',
  },
} as unknown as PlanContextFragment;

const mergedAction = (planId: string) =>
  ({
    id: '100',
    plan: { id: planId, generalContent: { actionTerm: 'ACTION' } },
    mergedWith: { id: '101', identifier: '2', plan: { id: planId } },
    status: { id: '1', identifier: 'merged', name: 'Merged', color: 'grey050' },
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
  it("uses the preset of the table's plan, not the host plan's", () => {
    // An organization page tab showing another plan, whose action preset was not fetched
    const tabPlan = {
      id: '2',
      name: 'Other plan',
      generalContent: { organizationTerm: 'ORGANIZATION' },
    } as unknown as PlanContextFragment;
    renderStatusCell(mergedAction('2'), tabPlan);
    expect(screen.getByText('Merged with action')).toBeInTheDocument();
  });

  it("uses the host plan's preset for its own actions", () => {
    renderStatusCell(mergedAction('1'), hostPlan);
    expect(screen.getByText('Merged with strategy')).toBeInTheDocument();
  });

  it("uses the table plan's preset for a related plan's action", () => {
    // The action may have been merged into one of the table plan's actions
    renderStatusCell(mergedAction('3'), hostPlan);
    expect(screen.getByText('Merged with strategy')).toBeInTheDocument();
  });
});
