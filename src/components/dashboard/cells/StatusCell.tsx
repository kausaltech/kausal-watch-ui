import styled from '@emotion/styled';

import { type PlanContextFragment } from '@/common/__generated__/graphql';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { PlanTermConcept, type TermPresets } from '@/common/terms';
import StatusBadge from '@/components/common/StatusBadge';

import { type ActionListAction } from '../dashboard.types';

interface Props {
  action: ActionListAction;
  plan: PlanContextFragment;
  /** The presets of the action's own plan, if it is from a related plan */
  presets?: TermPresets | null;
}

const StatusDisplay = styled.div`
  padding: ${(props) => props.theme.spaces.s050};
  height: 100%;
`;

const StatusCell = ({ action, plan, presets }: Props) => {
  const tAction = useTermTranslations(PlanTermConcept.Action, presets);

  if (action.status == null) {
    return null;
  }

  return (
    <StatusDisplay>
      <StatusBadge
        action={action}
        plan={plan}
        subtle
        statusName={action.mergedWith ? tAction('action-status-merged') : action.status.name}
      />
    </StatusDisplay>
  );
};

export default StatusCell;
