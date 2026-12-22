import { useTheme } from '@emotion/react';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import ContentLoader from '@common/components/ContentLoader';

import type {
  ActionListForGraphsQuery,
  ActionListForGraphsQueryVariables,
} from '@/common/__generated__/graphql';
import type { CommonContentBlockProps } from '@/common/blocks.types';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import ErrorMessage from '@/components/common/ErrorMessage';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import type { ActionsStatusGraphsProps } from '@/components/dashboard/ActionStatusGraphs';
import ActionStatusGraphs from '@/components/dashboard/ActionStatusGraphs';
import { usePlan } from '@/context/plan';

const GET_ACTION_LIST_FOR_GRAPHS: TypedDocumentNode<
  ActionListForGraphsQuery,
  ActionListForGraphsQueryVariables
> = gql`
  query ActionListForGraphs($plan: ID!, $categoryId: ID) {
    planActions(plan: $plan, category: $categoryId) {
      id
      color
      scheduleContinuous
      statusSummary {
        identifier
      }
      timeliness {
        identifier
      }
      implementationPhase {
        id
        identifier
        name
      }
    }
  }
`;

interface Props
  extends CommonContentBlockProps, Pick<ActionsStatusGraphsProps, 'chart' | 'shownDatasets'> {
  categoryId?: string;
  withContainer?: boolean;
}

const ActionStatusGraphsBlock = (props: Props) => {
  const { id = '', categoryId, columnProps, withContainer = true, ...graphsProps } = props;
  const plan = usePlan();
  const t = useTranslations();
  const tAction = useTermTranslations();
  const theme = useTheme();

  // add plan.feature.showActionUpdateStatus to backend
  const showUpdateStatus =
    theme.settings.dashboard?.showActionUpdateStatus === false ? false : true;

  const { loading, error, data } = useQuery(GET_ACTION_LIST_FOR_GRAPHS, {
    variables: {
      plan: plan.identifier,
      categoryId: categoryId ?? null,
    },
  });

  if (error) return <ErrorMessage message={t('error-loading-data')} details={error.message} />;
  if (loading || !data) return <ContentLoader message={t('loading')} />;
  const { planActions } = data;
  if (!planActions) {
    return <ErrorMessage message={t('error-loading-data')} details={tAction('actions-plural')} />;
  }

  if (withContainer) {
    return (
      <Container id={id}>
        <Row>
          <Col xl={{ size: 8, offset: 2 }} lg={{ size: 10, offset: 1 }} {...columnProps}>
            <ActionStatusGraphs
              actions={planActions}
              shownDatasets={{
                phase: true,
                progress: true,
                timeliness: showUpdateStatus,
              }}
              {...graphsProps}
            />
          </Col>
        </Row>
      </Container>
    );
  }

  return (
    <ActionStatusGraphs
      actions={planActions}
      shownDatasets={{ phase: true, progress: true, timeliness: showUpdateStatus }}
      {...graphsProps}
    />
  );
};

export default ActionStatusGraphsBlock;
