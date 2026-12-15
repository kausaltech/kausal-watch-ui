import styled from '@emotion/styled';

import { ActionTaskState } from '@/common/__generated__/graphql';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { PlanTermConcept, type TermTranslator } from '@/common/terms';

import { type ActionListAction, type ActionListPlan } from '../dashboard.types';

interface Props {
  action: ActionListAction;
  plan: ActionListPlan;
}

/** `tTask`: a term translator for the task concept */
export const getTaskCounts = (tasks: ActionListAction['tasks'] = [], tTask: TermTranslator) => {
  let tasksCount = tasks.length;
  let ontimeTasks = 0;
  let lateTasks = 0;
  let completedTasks = 0;
  const nowDate = new Date();

  tasks.forEach((task) => {
    switch (task.state) {
      case ActionTaskState.NotStarted:
      case ActionTaskState.InProgress:
        // A continuous task without a due date is never late
        if (task.dueAt && new Date(task.dueAt) < nowDate) lateTasks += 1;
        else ontimeTasks += 1;
        break;
      case ActionTaskState.Completed:
        completedTasks += 1;
        break;
      default:
        tasksCount -= 1;
    }
  });

  const displayTasksCount =
    tasksCount === 0
      ? tTask('action-no-tasks')
      : tTask('action-tasks-total', { count: tasksCount });

  return {
    total: tasksCount,
    displayTotal: displayTasksCount,
    onTime: ontimeTasks,
    late: lateTasks,
    completed: completedTasks,
  };
};

const TaskStatusViz = styled.div`
  display: flex;
  min-width: ${(props) => props.theme.spaces.s600};
  height: 8px;
  margin-bottom: ${(props) => props.theme.spaces.s050};
  background-color: ${(props) => props.theme.themeColors.light};

  .on-time {
    display: inline-block;
    background-color: ${({ theme }) => theme.taskStatusColors.onTime};
  }
  .late {
    display: inline-block;
    background-color: ${({ theme }) => theme.taskStatusColors.late};
  }
  .completed {
    display: inline-block;
    background-color: ${({ theme }) => theme.taskStatusColors.completed};
  }
`;

const VizLabel = styled.div`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  line-height: ${(props) => props.theme.lineHeightMd};
  hyphens: manual;

  &.active {
    font-weight: ${(props) => props.theme.fontWeightBold};
  }

  &.disabled {
    color: ${(props) => props.theme.themeColors.dark};
  }
`;

const TasksStatusCell = ({ action, plan }: Props) => {
  const tTask = useTermTranslations(PlanTermConcept.ActionTask, plan.generalContent);
  const taskCounts = getTaskCounts(action.tasks, tTask);

  return (
    <>
      <TaskStatusViz>
        <div
          className="completed"
          style={{
            width: `${(taskCounts.completed / taskCounts.total) * 100}%`,
          }}
        />
        <div className="late" style={{ width: `${(taskCounts.late / taskCounts.total) * 100}%` }} />
        <div
          className="on-time"
          style={{ width: `${(taskCounts.onTime / taskCounts.total) * 100}%` }}
        />
      </TaskStatusViz>
      <VizLabel className={taskCounts.total === 0 ? 'disabled' : undefined}>
        {taskCounts.displayTotal}
      </VizLabel>
    </>
  );
};

export default TasksStatusCell;
