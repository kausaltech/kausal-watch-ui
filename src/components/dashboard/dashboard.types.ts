import type {
  ActionListFilterFragment,
  ActionTableColumnFragment,
  AttributesBlockAttributeTypeFragment,
  DashboardActionListQuery,
  PlanContextFragment,
} from '@/common/__generated__/graphql';
import type {
  CategoryHierarchyMember,
  CategoryMappedAction,
  CategoryTypeHierarchy,
} from '@/common/categories';
import type { OrgMappedAction, OrganizationWithHierarchy } from '@/common/organizations';
import type { TermSource } from '@/common/terms';

type OrganizationInput = NonNullable<DashboardActionListQuery['planOrganizations']>[0];

export type ActionListOrganization = OrganizationWithHierarchy<OrganizationInput>;

type QueryAction = NonNullable<DashboardActionListQuery['planActions']>[0];

export type ActionListAction = QueryAction &
  OrgMappedAction<ActionListOrganization> &
  CategoryMappedAction<ActionListCategoryType, ActionListCategory>;

export type ActionListCategoryTypeFilterBlock = ActionListFilterFragment & {
  __typename?: 'CategoryTypeFilterBlock';
};

export type ActionListActionAttributeTypeFilterBlock = ActionListFilterFragment & {
  __typename?: 'ActionAttributeTypeFilterBlock';
};

type QueryCategoryType = NonNullable<DashboardActionListQuery['plan']>['categoryTypes'][0];

type CategoryInput = QueryCategoryType['categories'][0];

export type ActionListCategory = CategoryInput & CategoryHierarchyMember<ActionListCategoryType>;

export type ActionListCategoryType = QueryCategoryType & CategoryTypeHierarchy<ActionListCategory>;

export type ActionListPrimaryOrg = NonNullable<DashboardActionListQuery['plan']>['primaryOrgs'][0];

type ActionTableColumn = NonNullable<ActionTableColumnFragment['dashboardColumns']>[number];

export type ColumnBlock = ActionTableColumn['__typename'] | 'PlanColumnBlock';

export interface ColumnConfig {
  __typename: ColumnBlock;
  columnLabel?: string | null;
  /*
   * Carries the full attribute type of a FieldColumnBlock, including the
   * choice metadata that the per-action attribute selection leaves out.
   */
  attributeType?: AttributesBlockAttributeTypeFragment;
}

export interface ActionListPlan {
  id: string;
  name: string;
  identifier?: string;
  shortName?: string | null;
  viewUrl?: string | null;
  /* A plan may be either the plan context plan or a related plan; the latter
   * only fetches the action, task and organization presets, and no term forms
   * (they are only fetched with the plan context, see `src/common/terms.ts`). */
  terms?: TermSource['terms'];
  generalContent: Pick<
    PlanContextFragment['generalContent'],
    'actionTerm' | 'actionTaskTerm' | 'organizationTerm'
  > &
    Partial<Pick<PlanContextFragment['generalContent'], 'indicatorTerm'>>;
  image?: {
    rendition?: {
      src: string;
    } | null;
    /* Square-cropped rendition; only fetched for the plan context plan,
     * whose default rendition is a non-square 300x200 card image. */
    square?: {
      src: string;
    } | null;
  } | null;
  actionImplementationPhases: PlanContextFragment['actionImplementationPhases'];
}
