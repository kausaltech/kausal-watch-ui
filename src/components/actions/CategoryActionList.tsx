import styled from '@emotion/styled';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import ContentLoader from '@common/components/ContentLoader';

import type {
  ActionListQuery,
  ActionListQueryVariables,
  CategoriesForTreeMapQuery,
} from '@/common/__generated__/graphql';
import { getActionTermContext } from '@/common/i18n';
import ActionCard from '@/components/actions/ActionCard';
import ErrorMessage from '@/components/common/ErrorMessage';
import { Container } from '@/components/common/layout/LayoutGrid';
import { usePlan } from '@/context/plan';

const GET_ACTION_LIST: TypedDocumentNode<ActionListQuery, ActionListQueryVariables> = gql`
  query ActionList($plan: ID!, $clientUrl: String!) {
    planActions(plan: $plan) {
      ...ActionCard
      hasDependencyRelationships
      image {
        id
        rendition(size: "600x300") {
          id
          width
          height
          src
          alt
        }
      }
    }
  }
  ${ActionCard.fragments.action}
`;

const ActionListSection = styled.div`
  background-color: ${(props) => props.color};
  padding: ${(props) => props.theme.spaces.s200} 0 ${(props) => props.theme.spaces.s400};
`;

const SectionHeader = styled.h2`
  text-align: center;
  padding: ${(props) => props.theme.spaces.s100};
  border-radius: ${(props) => props.theme.cardBorderRadius};
  background-color: ${(props) => props.theme.themeColors.white};
  color: ${(props) => props.theme.headingsColor};
  margin-bottom: ${(props) => props.theme.spaces.s300};
`;

const EmptyActionListHeader = styled.p`
  text-align: center;
  opacity: 0.6;
  font-size: 1.2em;
  padding: ${(props) => props.theme.spaces.s100};
  border-radius: ${(props) => props.theme.cardBorderRadius};
  margin-bottom: ${(props) => props.theme.spaces.s300};
`;

const ListRow = styled.ul`
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  margin: 0 -0.5rem;
  padding: 0;

  .lazyload-wrapper {
    width: 100%;
  }

  .card {
    height: 100%;
  }
`;

const ListColumn = styled.li`
  flex: 0 0 50%;
  padding: 0.5rem;

  ${(props) => props.theme.breakpoints.up('md')} {
    flex: 0 0 33%;
  }

  ${(props) => props.theme.breakpoints.up('lg')} {
    flex: 0 0 25%;
  }
`;

type Category = NonNullable<CategoriesForTreeMapQuery['planCategories']>[number];

type CategoryActionListProps = {
  activeCategory: Category;
  categories: Category[];
};

function findAllChildren(categoryId: string, categories: Category[]): string[] {
  return categories
    .filter((category) => category.parent?.id === categoryId)
    .flatMap((child) => [child.id, ...findAllChildren(child.id, categories)]);
}

const CategoryActionList = ({ activeCategory, categories }: CategoryActionListProps) => {
  const t = useTranslations();
  const plan = usePlan();
  const { loading, error, data } = useQuery(GET_ACTION_LIST, {
    variables: {
      plan: plan.identifier,
      clientUrl: plan.viewUrl ?? '',
    },
  });
  if (loading) return <ContentLoader message={t('loading')} />;
  if (error)
    return (
      <ErrorMessage
        message={t('error-loading-actions', getActionTermContext(plan))}
        details={error?.message}
      />
    );

  const planActions = data?.planActions;
  const isCategoryRoot = activeCategory.parent == null;

  if (!planActions) {
    return (
      <ErrorMessage
        message={t('error-loading-actions', getActionTermContext(plan))}
        details={undefined}
      />
    );
  }

  // Root categories show only directly connected actions.
  const categoryIds = new Set([
    activeCategory.id,
    ...(isCategoryRoot ? [] : findAllChildren(activeCategory.id, categories)),
  ]);
  const filteredActions = planActions.filter((action) =>
    action.categories.some((category) => categoryIds.has(category.id))
  );
  if (filteredActions.length === 0) {
    return (
      <EmptyActionListHeader>
        {isCategoryRoot
          ? t('select-sector-for-actions', getActionTermContext(plan))
          : t('no-actions', getActionTermContext(plan))}
      </EmptyActionListHeader>
    );
  }
  const heading = t('filter-result-actions', getActionTermContext(plan));

  return (
    <ActionListSection>
      <Container>
        {heading && (
          <SectionHeader>
            {filteredActions.length} {heading}
          </SectionHeader>
        )}
        <ListRow>
          {filteredActions.map((action) => (
            <ListColumn key={action.id} className="mb-4 d-flex align-items-stretch">
              <ActionCard action={action} />
            </ListColumn>
          ))}
        </ListRow>
      </Container>
    </ActionListSection>
  );
};

export default CategoryActionList;
