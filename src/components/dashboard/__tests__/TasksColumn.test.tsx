import { screen } from '@testing-library/react';

import {
  ActionTaskState,
  type PlanContextFragment,
  PlanTermConcept,
} from '@/common/__generated__/graphql';
import type { TFunction } from '@/common/i18n';
import PlanContext from '@/context/plan';
import { render } from '@/tests/test-utils';

import { COLUMN_CONFIG } from '../dashboard.constants';
import type { ActionListAction } from '../dashboard.types';

const t = ((key: string) => key) as unknown as TFunction;

const tablePlan = {
  id: '1',
  name: 'Table plan',
  terms: [
    {
      concept: PlanTermConcept.ActionTask,
      forms: [
        { name: 'sg', value: 'work package' },
        { name: 'pl', value: 'work packages' },
      ],
      attributes: [],
    },
  ],
  generalContent: {
    actionTerm: 'ACTION',
    actionTaskTerm: 'TASK',
    organizationTerm: 'ORGANIZATION',
  },
} as unknown as PlanContextFragment;

// An action without tasks from a related plan that calls its tasks milestones
const action = {
  id: '100',
  tasks: [],
  plan: {
    id: '2',
    generalContent: {
      actionTerm: 'ACTION',
      actionTaskTerm: 'MILESTONE',
      organizationTerm: 'ORGANIZATION',
    },
  },
} as unknown as ActionListAction;

function renderInPlan(node: React.ReactNode) {
  render(<PlanContext.Provider value={tablePlan}>{node}</PlanContext.Provider>);
}

describe('TasksColumnBlock', () => {
  it("shows the table plan's task term in the cell", () => {
    renderInPlan(COLUMN_CONFIG.TasksColumnBlock.renderCell(t, action, tablePlan, null));
    expect(screen.getByText('No tasks')).toBeInTheDocument();
  });

  it("counts the tasks with the plan's custom task term", () => {
    const withTasks = {
      ...action,
      plan: tablePlan,
      tasks: [
        { id: '1', state: ActionTaskState.Completed, dueAt: '2000-01-01' },
        { id: '2', state: ActionTaskState.InProgress, dueAt: '2999-01-01' },
      ],
    } as unknown as ActionListAction;
    renderInPlan(COLUMN_CONFIG.TasksColumnBlock.renderCell(t, withTasks, tablePlan, null));
    expect(screen.getByText('Work packages (2)')).toBeInTheDocument();
  });

  it("shows the task term of the action's own plan in the tooltip", () => {
    renderInPlan(COLUMN_CONFIG.TasksColumnBlock.renderTooltipContent!(t, action, tablePlan));
    expect(screen.getByText('No milestones')).toBeInTheDocument();
  });
});
