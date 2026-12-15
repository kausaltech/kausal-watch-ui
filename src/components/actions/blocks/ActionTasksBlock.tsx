import type {
  ActionDetailsQuery,
  ActionMainContentBlocksFragment,
} from '@/common/__generated__/graphql';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { PlanTermConcept } from '@/common/terms';
import { ActionSection, SectionHeader } from '@/components/actions/ActionContent';
import TaskList from '@/components/actions/TaskList';
import PopoverTip from '@/components/common/PopoverTip';
import { Col, Row } from '@/components/common/layout/LayoutGrid';

type ActionTasksBlockFragment = Extract<
  ActionMainContentBlocksFragment,
  { __typename: 'ActionTasksBlock' }
>;

type ActionTasksBlockProps = {
  tasks: NonNullable<ActionDetailsQuery['action']>['tasks'];
  sections?: ActionTasksBlockFragment['sections'];
  heading?: string | null;
  helpText?: string | null;
};

const ActionTasksBlock = ({ tasks, sections, heading, helpText }: ActionTasksBlockProps) => {
  const tTask = useTermTranslations(PlanTermConcept.ActionTask);

  return (
    <div>
      <Row>
        <Col>
          <SectionHeader>
            {heading || tTask('action-tasks')}
            {helpText && <PopoverTip content={helpText} identifier="action-tasks" />}
          </SectionHeader>
        </Col>
      </Row>
      <Row>
        <Col>
          <ActionSection>
            <TaskList tasks={tasks} sections={sections} />
          </ActionSection>
        </Col>
      </Row>
    </div>
  );
};

export default ActionTasksBlock;
