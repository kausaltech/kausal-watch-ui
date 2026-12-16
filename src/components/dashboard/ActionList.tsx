import { useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';

import Alert from '@mui/material/Alert';
import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { useSuspenseQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { readableColor } from 'polished';

import {
  type ActionListPageFiltersFragment,
  ActionListPageView,
  type DashboardActionListQuery,
  type DashboardActionListQueryVariables,
} from '@/common/__generated__/graphql';
import { constructCatHierarchy, getCategoryString, mapActionCategories } from '@/common/categories';
import { getActionTermContext } from '@/common/i18n';
import {
  constructOrgHierarchy,
  mapResponsibleParties,
  orgHasActions,
} from '@/common/organizations';
import { themeShowsActionColorLegend } from '@/common/theme-settings';
import ActionCardList from '@/components/actions/ActionCardList';
import ActionColorLegend from '@/components/actions/ActionColorLegend';
import type {
  ActionListFilterSection,
  FilterValue,
  Filters,
} from '@/components/actions/ActionListFilters';
import ActionListFilters from '@/components/actions/ActionListFilters';
import ErrorPage from '@/components/common/ErrorPage';
import RichText from '@/components/common/RichText';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import { usePlan } from '@/context/plan';
import { useWorkflowSelector } from '@/context/workflow-selector';
import {
  ACTION_TABLE_COLUMN_FRAGMENT,
  ALL_ACTION_LIST_FILTERS,
} from '@/fragments/action-list.fragment';
import ActionStatusGraphs from './ActionStatusGraphs';
import type {
  ActionListAction,
  ActionListCategory,
  ActionListCategoryType,
  ActionListOrganization,
  ActionListPrimaryOrg,
  ColumnConfig,
} from './dashboard.types';

// Legacy exports preserved after migrating types to dashboard.types
export * from './dashboard.types';

const ActionStatusTable = dynamic(() => import('./ActionStatusTable'));

const ActionListSection = styled.div`
  padding-bottom: ${(props) => props.theme.spaces.s050};
  background-color: ${(props) => props.theme.neutralLight};
  color: ${(props) =>
    readableColor(
      props.theme.neutralLight,
      props.theme.themeColors.black,
      props.theme.themeColors.white
    )};
  a {
    color: ${(props) =>
      readableColor(
        props.theme.neutralLight,
        props.theme.themeColors.black,
        props.theme.themeColors.white
      )};
  }
`;

const ActionListHeader = styled.div`
  padding-top: ${(props) => props.theme.spaces.s300};
  margin-bottom: ${(props) => props.theme.spaces.s100};
  background-color: ${(props) => props.theme.neutralLight};

  h1 {
    font-size: ${(props) => props.theme.fontSizeXl};
    margin-bottom: ${(props) => props.theme.spaces.s150};
    color: ${(props) =>
      readableColor(
        props.theme.neutralLight,
        props.theme.headingsColor,
        props.theme.themeColors.white
      )};

    ${(props) => props.theme.breakpoints.up('md')} {
      font-size: ${(props) => props.theme.fontSizeXxl};
    }
  }
`;

const ColorLegend = styled(ActionColorLegend)`
  margin: ${({ theme }) => `${theme.spaces.s400} 0 ${theme.spaces.s300}`};
`;

const IndicatorsTabs = styled.div`
  background-color: ${(props) => props.theme.neutralLight};
  margin-bottom: ${(props) => props.theme.spaces.s200};
`;

const Tab = styled.button`
  background: ${(props) => props.theme.brandDark};
  color: ${(props) =>
    readableColor(
      props.theme.brandDark,
      props.theme.themeColors.black,
      props.theme.themeColors.white
    )};
  display: inline-block;
  border: none;
  margin: 0;
  padding: ${(props) =>
    `${props.theme.spaces.s050} ${props.theme.spaces.s150} ${props.theme.spaces.s100}`};
  text-decoration: none;
  cursor: pointer;
  text-align: center;

  &:hover,
  &:focus {
    color: ${(props) =>
      readableColor(
        props.theme.brandDark,
        props.theme.themeColors.dark,
        props.theme.themeColors.light
      )};
  }
  &.active {
    color: ${(props) => props.theme.linkColor};
    background: ${(props) => props.theme.themeColors.white};
    &:hover {
      color: ${(props) => props.theme.themeColors.black};
    }
  }
`;

const commonCategory = gql`
  fragment CommonCategory on Category {
    id
    common @include(if: $relatedPlanActions) {
      id
      identifier
      name
      order
    }
  }
`;

const planFragment = gql`
  fragment Plan on Plan {
    id
    categoryTypes(usableForActions: true) {
      id
      identifier
      name
      usableForActions
      hideCategoryIdentifiers
      common {
        identifier
        name
        hideCategoryIdentifiers
      }
      categories {
        identifier
        order
        name
        parent {
          id
          common @include(if: $relatedPlanActions) {
            id
          }
        }
        ...CommonCategory

        color
        iconSvgUrl
        iconImage {
          id
          rendition(size: "120x120", crop: false) {
            id
            src
          }
        }
        categoryPage {
          id
          live
        }
      }
    }
    primaryOrgs {
      id
      abbreviation
      name
    }
  }
  ${commonCategory}
`;

const actionFragment = gql`
  fragment RelatedPlan on Plan {
    id
    ... on Plan @include(if: $relatedPlanActions) {
      shortName
      name
      shortIdentifier
      versionName
      viewUrl(clientUrl: $clientUrl)
      hideActionIdentifiers
      publishedAt
      image {
        id
        rendition(size: "128x128", crop: true) {
          id
          src
        }
      }
      generalContent {
        id
        actionTaskTerm
        organizationTerm
      }
      actionImplementationPhases {
        id
        identifier
        name
        order
        color
      }
    }
  }

  fragment Action on Action {
    id
    identifier
    name(hyphenated: true)
    viewUrl(clientUrl: $clientUrl) @include(if: $relatedPlanActions)
    color
    hasDependencyRelationships
    manualStatusReason
    status {
      id
      identifier
      name
      color
    }
    categories {
      id
      common {
        id
      }
    }
    implementationPhase {
      id
      identifier
      name
      order
    }
    statusSummary {
      identifier
      label
      isActive
      isCompleted
      sentiment
    }
    timeliness {
      identifier
    }
    completion
    officialName
    updatedAt
    scheduleContinuous
    startDate
    endDate
    order
    plan {
      ...RelatedPlan
    }
    schedule {
      id
    }
    impact {
      id
      identifier
    }
    attributes {
      __typename
      id
      type {
        id
        identifier
        name
        unit {
          id
          name
          shortName
        }
        format
      }
      ... on AttributeChoice {
        choice {
          id
          name
        }
        text
      }
      ... on AttributeText {
        value
      }
      ... on AttributeRichText {
        value
      }
      ... on AttributeNumericValue {
        numericValue: value
      }
      ... on AttributeCategoryChoice {
        categories {
          id
          identifier
          name
          helpText
          color
          iconSvgUrl
          iconImage {
            id
            rendition(size: "400x400", crop: false) {
              id
              src
            }
          }
          type {
            id
            hideCategoryIdentifiers
          }
          parent {
            id
            color
            iconSvgUrl
            iconImage {
              id
              rendition(size: "400x400", crop: false) {
                id
                src
              }
            }
          }
        }
      }
    }
    responsibleParties {
      id
      role
      organization {
        id
        abbreviation
        name
      }
      hasContactPerson
    }
    primaryOrg {
      id
      abbreviation
      name
      logo {
        id
        rendition(size: "128x128", crop: true) {
          id
          src
        }
      }
    }
    tasks {
      id
      state
      dueAt
      isContinuous
    }
    mergedWith {
      id
      identifier
      viewUrl(clientUrl: $clientUrl)
      plan {
        id
        shortName
        viewUrl(clientUrl: $clientUrl)
      }
    }
    indicatorsCount
    hasIndicatorsWithGoals
  }
`;

const organizationFragment = gql`
  fragment Organization on Organization {
    id
    abbreviation
    name
    contactPersonCount
    actionCount
    classification {
      id
      name
    }
    parent {
      id
    }
  }
`;

export const GET_ACTION_LIST: TypedDocumentNode<
  DashboardActionListQuery,
  DashboardActionListQueryVariables
> = gql`
  query DashboardActionList(
    $plan: ID!
    $relatedPlanActions: Boolean!
    $path: String!
    $clientUrl: String
    $workflow: WorkflowState
  ) @workflow(state: $workflow) {
    plan(id: $plan) {
      ...Plan
    }
    planActions(plan: $plan) @skip(if: $relatedPlanActions) {
      ...Action
    }
    relatedPlanActions(plan: $plan) @include(if: $relatedPlanActions) {
      ...Action
    }
    planPage(plan: $plan, path: $path) {
      id
      __typename
      ...ActionTableColumn
    }

    planOrganizations(
      plan: $plan
      withAncestors: true
      forContactPersons: true
      forResponsibleParties: true
      includeRelatedPlans: $relatedPlanActions
    ) {
      ...Organization
    }
  }
  ${planFragment}
  ${actionFragment}
  ${organizationFragment}
  ${ACTION_TABLE_COLUMN_FRAGMENT}
`;

type FilterChangeCallback = (id: string, value: FilterValue) => void;

type ActionListProps = {
  actions: NonNullable<DashboardActionListQuery['planActions']>;
  columns: ColumnConfig[];
  categoryTypes: NonNullable<DashboardActionListQuery['plan']>['categoryTypes'];
  organizations: NonNullable<DashboardActionListQuery['planOrganizations']>;
  availableFilters: ActionListPageFiltersFragment;
  activeFilters: Filters;
  onFilterChange: FilterChangeCallback;
  title: string;
  leadContent?: string;
  headingHierarchyDepth: number;
  includeRelatedPlans: boolean;
  defaultView: ActionListPageView;
  primaryOrgs: ActionListPrimaryOrg[];
  testId?: string;
};

function hasActivePrimaryCategoryFilter(
  activeFilters: Filters,
  primaryCatType?: ActionListCategoryType
) {
  if (!primaryCatType?.identifier) return false;

  const value = activeFilters[getCategoryString(primaryCatType.identifier)];
  return Array.isArray(value) ? value.length > 0 : Boolean(value);
}

const ActionList = (props: ActionListProps) => {
  const {
    actions,
    categoryTypes,
    organizations,
    availableFilters,
    activeFilters,
    onFilterChange,
    title,
    leadContent,
    defaultView,
    headingHierarchyDepth,
    primaryOrgs,
    includeRelatedPlans,
    columns,
    testId,
  } = props;

  const t = useTranslations();
  const theme = useTheme();
  const plan = usePlan();
  // Columns are configured in the admin UI; no columns hides the tab.
  const supportDashboard = columns.length > 0;

  const displayDashboard =
    supportDashboard &&
    (activeFilters.view === 'dashboard' ||
      (activeFilters.view == null && defaultView === ActionListPageView.Dashboard));

  // Do not call it Dashboard in English if pie charts are hidden
  const dashboardLabel =
    theme.settings.dashboard.showPieCharts !== false ? t('dashboard') : t('dashboard-overview');
  const orgs: ActionListOrganization[] = useMemo(() => {
    const result = constructOrgHierarchy(organizations);
    if (includeRelatedPlans) {
      // Organizations can have actions in other plans
      return result;
    }
    return result.filter(orgHasActions);
  }, [organizations, includeRelatedPlans]);
  const cts: ActionListCategoryType[] = useMemo(() => {
    return constructCatHierarchy<ActionListCategory, ActionListCategoryType>(
      categoryTypes,
      includeRelatedPlans
    );
  }, [categoryTypes, includeRelatedPlans]);
  const primaryCommonIdentifier = plan.primaryActionClassification?.common?.identifier;
  const primaryCategoryTypeId = plan.primaryActionClassification?.id;
  const primaryCatType = includeRelatedPlans
    ? primaryCommonIdentifier
      ? cts.find((ct) => ct.identifier === primaryCommonIdentifier)
      : undefined
    : primaryCategoryTypeId
      ? cts.find((ct) => ct.id === primaryCategoryTypeId)
      : undefined;

  const filterSections: ActionListFilterSection[] = useMemo(() => {
    const opts = {
      mainConfig: availableFilters,
      plan,
      orgs,
      primaryOrgs,
      filterByCommonCategory: includeRelatedPlans,
      t,
    };
    return ActionListFilters.constructFilters(opts);
  }, [availableFilters, plan, orgs, primaryOrgs, includeRelatedPlans, t]);

  const actionsWithRps = mapResponsibleParties(actions, orgs);
  const mappedActions: ActionListAction[] = mapActionCategories<
    ActionListCategoryType,
    ActionListCategory,
    ActionListAction
  >(actionsWithRps, cts, primaryCatType, headingHierarchyDepth, includeRelatedPlans);
  const enabledFilters = filterSections
    .map((section) => section.filters.filter((filter) => activeFilters[filter.id]))
    .flat();

  let filteredActions = mappedActions;
  enabledFilters.forEach((filter) => {
    filteredActions = filteredActions.filter((action) => {
      if (filter.useValueFilterId) {
        if (!activeFilters[filter.id]) return false;
        return filter.filterAction(activeFilters[filter.useValueFilterId], action);
      } else {
        return filter.filterAction(activeFilters[filter.id], action);
      }
    });
  });

  let groupBy: 'category' | 'primaryOrg' | 'plan' = 'category';

  if (
    plan.features.hasActionPrimaryOrgs &&
    hasActivePrimaryCategoryFilter(activeFilters, primaryCatType)
  ) {
    groupBy = 'primaryOrg';
  }

  // for umbrella plans group by plan if no common category exists
  if (includeRelatedPlans && !plan.primaryActionClassification?.common) {
    groupBy = 'plan';
  }

  if (includeRelatedPlans && !plan.primaryActionClassification?.common) groupBy = 'plan';

  // add plan.feature.showActionUpdateStatus to backend
  const showUpdateStatus =
    theme.settings.dashboard?.showActionUpdateStatus === false ? false : true;

  const showColorLegend = themeShowsActionColorLegend(theme);

  return (
    <>
      <ActionListSection id="actions" data-testid={testId}>
        <ActionListHeader>
          <Container>
            <h1>{title}</h1>
            {leadContent && (
              <Row>
                <Col sm="12" md="8" className="mb-5">
                  <RichText html={leadContent} />
                </Col>
              </Row>
            )}
            <Row>
              <Col sm="12">
                <ActionListFilters
                  filterSections={filterSections}
                  activeFilters={activeFilters}
                  onChange={onFilterChange}
                  actionCount={filteredActions.length}
                />
              </Col>
            </Row>
          </Container>
        </ActionListHeader>
      </ActionListSection>
      <IndicatorsTabs>
        <Container>
          {supportDashboard && (
            <div role="tablist">
              <Tab
                className={`nav-link ${!displayDashboard ? 'active' : ''}`}
                onClick={() => onFilterChange('view', 'list')}
                role="tab"
                tabIndex={0}
                aria-selected={!displayDashboard}
                aria-controls="list-view"
                id="list-tab"
              >
                {t('actions-as-list')}
              </Tab>

              <Tab
                className={`nav-link ${displayDashboard ? 'active' : ''}`}
                onClick={() => onFilterChange('view', 'dashboard')}
                role="tab"
                tabIndex={0}
                aria-selected={displayDashboard}
                aria-controls="dashboard-view"
                id="dashboard-tab"
              >
                {dashboardLabel}
              </Tab>
            </div>
          )}
        </Container>
      </IndicatorsTabs>
      <Container fluid="lg">
        <div
          id="list-view"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby="list-tab"
          hidden={!displayDashboard}
        >
          {displayDashboard && filteredActions.length > 0 ? (
            <>
              {theme.settings.dashboard.showPieCharts !== false && (
                <ActionStatusGraphs
                  actions={filteredActions}
                  shownDatasets={{
                    phase: true,
                    progress: true,
                    timeliness: showUpdateStatus,
                  }}
                />
              )}
              <ActionStatusTable
                actions={filteredActions}
                orgs={orgs}
                plan={plan}
                hasRelatedPlans={includeRelatedPlans}
                enableExport={true}
                columns={columns}
              />
            </>
          ) : (
            <Alert severity="info">{t('search-no-results')}</Alert>
          )}
        </div>
      </Container>
      <Container>
        <div
          id="dashboard-view"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby="dashboard-tab"
          hidden={displayDashboard}
        >
          {!displayDashboard && filteredActions.length > 0 ? (
            <>
              {showColorLegend && <ColorLegend actions={filteredActions} align="start" />}
              <ActionCardList
                actions={filteredActions}
                groupBy={groupBy}
                includeRelatedPlans={includeRelatedPlans}
                headingHierarchyDepth={headingHierarchyDepth}
                compactTopMargin={showColorLegend}
              />
            </>
          ) : (
            <Alert severity="info">{t('search-no-results')}</Alert>
          )}
        </div>
      </Container>
    </>
  );
};

type StatusboardProps = {
  title: string;
  leadContent: string;
  defaultView: ActionListPageView;
  availableFilters: ActionListPageFiltersFragment;
  filters: Filters;
  onFilterChange: FilterChangeCallback;
  headingHierarchyDepth: number;
  includeRelatedPlans: boolean;
  testId?: string;
};

function ActionListLoader(props: StatusboardProps) {
  const {
    title,
    leadContent,
    defaultView,
    filters,
    onFilterChange,
    availableFilters,
    headingHierarchyDepth,
    includeRelatedPlans,
    testId,
  } = props;
  const plan = usePlan();
  const t = useTranslations();
  const { workflow, setLoading } = useWorkflowSelector();
  useEffect(() => setLoading(false));
  const { error, data } = useSuspenseQuery(GET_ACTION_LIST, {
    variables: {
      plan: plan.identifier,
      relatedPlanActions: includeRelatedPlans,
      path: '/actions',
      clientUrl: plan.viewUrl,
      workflow,
    },
  });

  if (error || !data || !data.plan)
    return (
      <ErrorPage
        message={t('error-loading-actions', getActionTermContext(plan))}
        details={error?.message}
      />
    );

  const { plan: loadedPlan, planOrganizations, planPage } = data;
  const { categoryTypes, primaryOrgs } = loadedPlan;
  const actions = includeRelatedPlans ? data.relatedPlanActions : data.planActions;

  return (
    <ActionList
      title={title}
      columns={
        planPage?.__typename === 'ActionListPage'
          ? ((planPage.dashboardColumns as ColumnConfig[]) ?? [])
          : []
      }
      leadContent={leadContent}
      defaultView={defaultView}
      headingHierarchyDepth={headingHierarchyDepth}
      availableFilters={availableFilters}
      activeFilters={filters}
      onFilterChange={onFilterChange}
      organizations={planOrganizations ?? []}
      actions={actions ?? []}
      categoryTypes={categoryTypes}
      primaryOrgs={primaryOrgs}
      includeRelatedPlans={includeRelatedPlans}
      testId={testId}
    />
  );
}
ActionListLoader.fragments = {
  listFilters: ALL_ACTION_LIST_FILTERS,
};

export default ActionListLoader;
