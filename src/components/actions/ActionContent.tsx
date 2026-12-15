'use client';

import { type JSX, useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';

import { css, useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { captureMessage } from '@sentry/nextjs';
import { useTranslations } from 'next-intl';
import { useHotkeys } from 'react-hotkeys-hook';

import {
  type ActionAsideContentBlocksFragment,
  type ActionDetailsQuery,
  type ActionMainContentBlocksFragment,
} from '@/common/__generated__/graphql';
import dayjs from '@/common/dayjs';
import { deploymentType } from '@/common/environment';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { getActionImage, getBgImageAlignment } from '@/common/images';
import { getActionLinkProps } from '@/common/links';
import ActionContactPersonsBlock from '@/components/actions/blocks/ActionContactPersonsBlock';
import ActionDescriptionBlock from '@/components/actions/blocks/ActionDescriptionBlock';
import ActionLeadParagraphBlock from '@/components/actions/blocks/ActionLeadParagraphBlock';
import ActionLinksBlock from '@/components/actions/blocks/ActionLinksBlock';
import ActionMergedActionsBlock from '@/components/actions/blocks/ActionMergedActionsBlock';
import ActionOfficialNameBlock from '@/components/actions/blocks/ActionOfficialNameBlock';
import ActionPledgesBlock from '@/components/actions/blocks/ActionPledgesBlock';
import ActionRelatedActionsBlock from '@/components/actions/blocks/ActionRelatedActionsBlock';
import ActionRelatedIndicatorsBlock from '@/components/actions/blocks/ActionRelatedIndicatorsBlock';
import ActionResponsiblePartiesBlock from '@/components/actions/blocks/ActionResponsiblePartiesBlock';
import ActionScheduleBlock from '@/components/actions/blocks/ActionScheduleBlock';
import ActionTasksBlock from '@/components/actions/blocks/ActionTasksBlock';
import ReportComparisonBlock from '@/components/actions/blocks/ReportComparisonBlock';
import ActionAttribute from '@/components/common/ActionAttribute';
import AttributesBlock from '@/components/common/AttributesBlock';
import type { FeedbackFormAdditionalField } from '@/components/common/FeedbackForm';
import PopoverTip from '@/components/common/PopoverTip';
import StatusBadge from '@/components/common/StatusBadge';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import ExpandableFeedbackFormBlock from '@/components/contentblocks/ExpandableFeedbackFormBlock';
import PlanDatasetsBlock from '@/components/contentblocks/PlanDatasetsBlock';
import IndicatorCausalVisualisation from '@/components/indicators/IndicatorCausalVisualisation';
import ActionVersionHistory from '@/components/versioning/ActionVersionHistory';
import { ACTION_CONTENT_MAIN_BOTTOM } from '@/constants/containers';
import { type PlanContextType, usePlan } from '@/context/plan';
import { PRINT_MODE_SELECTOR } from '@/context/print';
import { useWorkflowSelector } from '@/context/workflow-selector';
import ChangeHistory from '../common/ChangeHistory';
import ActionHero from './ActionHero';
import ActionImpact from './ActionImpact';
import ActionPager from './ActionPager';
import ActionStatus from './ActionStatus';
import ActionUpdatesList from './ActionUpdatesList';
import CategoryTags from './CategoryTags';
import EmissionScopeIcon from './EmissionScopeIcon';
import ExportActionPdfButton from './ExportActionPdfButton';
import { PhaseTimeline } from './PhaseTimeline';
import { hasVisibleTasks } from './TaskList';
import RestrictedBlockWrapper from './blocks/RestrictedBlockWrapper';
import { ActionDependenciesBlock } from './blocks/action-dependencies/ActionDependenciesBlock';

export type ActionContentAction = NonNullable<ActionDetailsQuery['action']>;

const LastUpdated = styled.div`
  margin-bottom: 1em;
  color: ${(props) => props.theme.themeColors.dark};
  font-size: ${(props) => props.theme.fontSizeBase};
`;

export const ActionSection = styled.div`
  margin-bottom: ${(props) => props.theme.spaces.s200};
`;

const PrimaryHeader = styled.h2`
  font-size: ${(props) => props.theme.fontSizeBase};
`;

const PrimaryHeaderInline = styled(PrimaryHeader)`
  margin-bottom: 0;
`;

const SideHeader = styled.h3`
  font-size: ${(props) => props.theme.fontSizeBase};
`;

const StyledProgressCard = styled.div`
  background: ${({ theme }) => theme.cardBackground.secondary};
  border-radius: ${({ theme }) => theme.cardBorderRadius};
  padding: ${({ theme }) => `${theme.spaces.s200} ${theme.spaces.s100}`};
  margin-bottom: ${(props) => props.theme.spaces.s050};

  @media print {
    background: #fff;
  }
`;

const StyledProgressHeaderContainer = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: ${(props) => props.theme.spaces.s050};
`;

export const SectionHeader = styled.h2`
  font-size: ${(props) => props.theme.fontSizeLg};
  margin-bottom: ${(props) => props.theme.spaces.s200};
`;

const SolidSection = styled.div`
  padding: ${(props) => props.theme.spaces.s100} 0;
  margin-bottom: ${(props) => props.theme.spaces.s300};
`;

const ContentGroup = styled.div<{ $vertical: boolean }>`
  ${(props) =>
    props.$vertical &&
    css`
      max-width: 576px;
    `}
  margin: ${(props) => props.theme.spaces.s100} auto ${(props) => props.theme.spaces.s300};
  padding: ${(props) => props.theme.spaces.s200} 0 0;
  border-top: 1px solid ${(props) => props.theme.graphColors.grey040};
  border-bottom: 1px solid ${(props) => props.theme.graphColors.grey040};
  text-align: left;

  h2 {
    font-size: ${(props) => props.theme.fontSizeLg};
    margin-bottom: ${(props) => props.theme.spaces.s200};
  }
`;

const StyledContentGrid = styled(Container)`
  display: grid;
  grid-gap: var(--bs-gutter-x);
  /* Not wider than the container, whatever the content's min width */
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    'top'
    'aside'
    'bottom';
  align-items: start;

  ${(props) => props.theme.breakpoints.up('md')} {
    grid-template-columns: 7fr 5fr;
    grid-template-rows: auto 1fr;
    grid-template-areas:
      'top aside'
      'bottom aside';
  }

  ${(props) => props.theme.breakpoints.up('lg')} {
    grid-template-columns: 8fr 4fr;
  }

  /* Single column like the printed page, which is narrower than md */
  ${PRINT_MODE_SELECTOR} & {
    grid-template-columns: none;
    grid-template-rows: none;
    grid-template-areas:
      'top'
      'aside'
      'bottom';
  }
`;

const StyledMainTop = styled.div`
  grid-area: top;
`;

const StyledAside = styled.div`
  grid-area: aside;
`;

const StyledMainBottom = styled(Col)`
  grid-area: bottom;
  container-type: inline-size;
  container-name: ${ACTION_CONTENT_MAIN_BOTTOM};
`;

function getMaxImpact(plan: PlanContextType) {
  const max = plan.actionImpacts.reduce<number | null>((planMax, item) => {
    const val = parseInt(item.identifier, 10);
    if (!planMax || val > planMax) return val;
    return planMax;
  }, null);
  return max;
}

function LegacyUpdatedAt({ date }: { date: string }) {
  const updated = dayjs(date).format('L');
  const t = useTranslations();

  return (
    <ActionSection>
      <LastUpdated>
        {t('action-last-updated')} {updated}
      </LastUpdated>
    </ActionSection>
  );
}

type SectionIdentifier = 'detailsMainTop' | 'detailsMainBottom' | 'detailsAside';

type ActionContentBlockProps = {
  block: ActionMainContentBlocksFragment | ActionAsideContentBlocksFragment;
  action: ActionContentAction;
  section: SectionIdentifier;
  pageId: string | null;
};
function ActionContentBlock(props: ActionContentBlockProps) {
  const { block, action, section, pageId } = props;
  const plan = usePlan();
  switch (block.__typename) {
    case 'ActionDependenciesBlock':
      if (!action.dependencyRole || !action.allDependencyRelationships?.length) {
        return null;
      }

      return (
        <ActionDependenciesBlock
          action={action}
          activeActionId={action.id}
          title={block.fieldLabel || undefined}
          helpText={block.fieldHelpText || undefined}
          showTitle
        />
      );
    case 'ActionDescriptionBlock':
      if (!action.description) return null;
      return <ActionDescriptionBlock content={action.description} fieldLabel={block.fieldLabel} />;
    case 'ActionLeadParagraphBlock':
      if (!action.leadParagraph) return null;
      return (
        <ActionLeadParagraphBlock content={action.leadParagraph} fieldLabel={block.fieldLabel} />
      );
    case 'ActionOfficialNameBlock':
      return <ActionOfficialNameBlock plan={plan} block={block} action={action} />;
    case 'ActionLinksBlock': {
      const { links } = action;
      if (!links.length) return null;
      return <ActionLinksBlock links={links} />;
    }
    case 'ActionMergedActionsBlock':
      if (!action.mergedActions.length) return null;
      return <ActionMergedActionsBlock actions={action.mergedActions} />;
    case 'ActionRelatedActionsBlock':
      if (!action.relatedActions.length) return null;
      return (
        <ActionRelatedActionsBlock
          plan={plan}
          heading={block.fieldLabel}
          helpText={block.fieldHelpText}
          relatedActions={action.relatedActions}
        />
      );
    case 'ActionRelatedIndicatorsBlock':
      if (!action.relatedIndicators.length) return null;
      return (
        <ActionRelatedIndicatorsBlock actionId={action.id} indicators={action.relatedIndicators} />
      );
    case 'ActionTasksBlock':
      if (!hasVisibleTasks(action.tasks, block.sections)) return null;
      return (
        <ActionTasksBlock
          tasks={action.tasks}
          sections={block.sections}
          heading={block.fieldLabel}
          helpText={block.fieldHelpText}
        />
      );
    case 'ActionContactPersonsBlock':
      if (!action.contactPersons?.length) return null;
      return <ActionContactPersonsBlock contactPersons={action.contactPersons} />;
    case 'ActionResponsiblePartiesBlock':
      if (!action.responsibleParties.length) return null;
      return (
        <ActionResponsiblePartiesBlock
          block={block}
          responsibleParties={action.responsibleParties}
        />
      );
    case 'ActionScheduleBlock':
      return <ActionScheduleBlock heading={block.fieldLabel ?? ''} action={action} plan={plan} />;
    case 'ActionContentSectionBlock': {
      const { heading, helpText, layout, blocks } = block;
      return (
        <ActionContentSectionBlock
          blocks={blocks}
          action={action}
          section={section}
          heading={heading}
          layout={layout}
          helpText={helpText}
          pageId={pageId}
        />
      );
    }
    case 'ActionContactFormBlock': {
      return (
        <ExpandableFeedbackFormBlock
          action={action}
          pageId={pageId}
          heading={block.heading ?? undefined}
          description={block.description ?? undefined}
          emailVisible={block.emailVisible ?? undefined}
          emailRequired={block.emailRequired ?? undefined}
          feedbackVisible={block.feedbackVisible ?? undefined}
          feedbackRequired={block.feedbackRequired ?? undefined}
          fields={block.fields as FeedbackFormAdditionalField[]}
        />
      );
    }
    case 'ActionContentCategoryTypeBlock': {
      const categories = action.categories.filter((cat) => cat.type.id === block.categoryType.id);
      return <CategoryTags categories={categories} types={[block.categoryType]} />;
    }
    case 'ActionContentAttributeTypeBlock': {
      const attribute = action.attributes.find((attr) => attr.type.id === block.attributeType.id);
      if (!attribute) return null;
      return <ActionAttribute attribute={attribute} attributeType={block.attributeType} />;
    }
    case 'ActionPledgesBlock':
      if (!action.pledges?.length) return null;
      return <ActionPledgesBlock pledges={action.pledges} heading={block.fieldLabel} />;
    case 'PlanDatasetsBlock': {
      const { heading, helpText, datasetSchema } = block;
      const dataset =
        action?.datasets && datasetSchema?.uuid
          ? action.datasets.find((set) => set?.schema?.uuid === datasetSchema.uuid)
          : undefined;
      if (!dataset?.schema) return null;
      return (
        <PlanDatasetsBlock
          heading={heading}
          helpText={helpText}
          data={dataset.dataPoints}
          schema={dataset.schema}
        />
      );
    }
    case 'ReportComparisonBlock':
      return <ReportComparisonBlock plan={plan} block={block} action={action} />;
    case 'ChangeLogMessageBlock': {
      if (!plan.features.enableChangeLog) {
        return null;
      }

      /**
       * Ensure we display basic updated at information if the user has added
       * a ChangeLogMessageBlock but it has no content. Otherwise no updated at
       * information will be visible.
       */
      if (!action.changeLogMessage) {
        return <LegacyUpdatedAt date={action.updatedAt} />;
      }

      return (
        <ChangeHistory
          entityType="action"
          entityId={String(action.id)}
          entry={action.changeLogMessage}
          fieldLabel={block.fieldLabel}
          fieldHelpText={block.fieldHelpText}
        />
      );
    }
    case 'IndicatorCausalChainBlock':
      return null;
    default:
      console.error('Unknown action content block', (block as { __typename?: string }).__typename);
      return null;
  }
}

type ActionContentBlockGroupProps = Omit<ActionContentBlockProps, 'block'> & {
  blocks: ActionContentBlockProps['block'][];
};

type ActionContentAttributeTypeBlock = ActionContentBlockProps['block'] & {
  __typename: 'ActionContentAttributeTypeBlock';
};
type ActionContentCategoryTypeBlock = ActionContentBlockProps['block'] & {
  __typename: 'ActionContentCategoryTypeBlock';
};

function ActionContentBlockGroup(props: ActionContentBlockGroupProps) {
  const { blocks, action, section } = props;
  const blockType = blocks[0].__typename;

  if (blockType === 'ActionContentAttributeTypeBlock') {
    const types = new Map(
      blocks.map((block) => {
        const { attributeType } = block as ActionContentAttributeTypeBlock;
        (attributeType as Record<string, unknown>).meta = (block as Record<string, unknown>).meta;
        return [attributeType.id, attributeType];
      })
    );

    // Render attributes in the order specified by blocks; action.attributes may have different order
    const attributesByType = new Map(action.attributes.map((att) => [att.type.id, att]));
    const attributes: typeof action.attributes = [];
    for (const block of blocks) {
      const typeId = (block as ActionContentAttributeTypeBlock).attributeType.id;
      const attribute = attributesByType.get(typeId);
      if (attribute != null) {
        attributes.push(attribute);
      }
    }
    if (!attributes.length) return null;
    return (
      <ActionSection>
        <AttributesBlock
          attributes={attributes}
          types={Array.from(types.values())}
          vertical={section === 'detailsAside'}
        />
      </ActionSection>
    );
  } else if (blockType === 'ActionContentCategoryTypeBlock') {
    const types = new Map(
      blocks.map((block) => {
        const { categoryType } = block as ActionContentCategoryTypeBlock;
        return [categoryType.id, categoryType];
      })
    );
    const categories = (action.categories || []).filter((cat) => types.get(cat.type.id));

    if (!categories.length) return null;
    return (
      <ActionSection>
        <CategoryTags categories={categories} types={Array.from(types.values())} />
      </ActionSection>
    );
  } else {
    console.error('Unsupported content block group', blockType);
  }
  return null;
}

function ActionContentProgressContainer({ action }: Pick<ActionContentProps, 'action'>) {
  const plan = usePlan();
  const t = useTranslations();
  const tAction = useTermTranslations();
  const hasReason = !!action.manualStatusReason;
  const isBadgeVisible = action.status && action.status.identifier !== 'undefined' && !hasReason;

  const commonStatusBadgeProps = {
    action,
    plan,
    statusName: action.mergedWith ? tAction('action-status-merged') : action.status?.name,
  };

  return (
    <>
      {(!!action.implementationPhase || isBadgeVisible) && (
        <StyledProgressHeaderContainer>
          <PrimaryHeaderInline>{t('action-progress')}</PrimaryHeaderInline>
          {isBadgeVisible && <StatusBadge {...commonStatusBadgeProps} />}
        </StyledProgressHeaderContainer>
      )}

      {!!action.implementationPhase && (
        <StyledProgressCard>
          <PhaseTimeline
            phases={plan.actionImplementationPhases}
            activePhase={action.implementationPhase}
            isContinuous={action.scheduleContinuous}
          />
        </StyledProgressCard>
      )}

      {hasReason && (
        <StatusBadge {...commonStatusBadgeProps} reason={action.manualStatusReason ?? undefined} />
      )}
    </>
  );
}

type ActionContentSectionBlockProps = Pick<
  ActionContentBlockProps,
  'action' | 'section' | 'pageId'
> & {
  blocks: unknown;
  heading: string | null;
  helpText: string | null;
  layout: string | null;
};

function ActionContentSectionBlock(props: ActionContentSectionBlockProps) {
  const { blocks, action, section, heading, helpText, layout, pageId } = props;
  const renderableBlocks = blocks as Array<ActionContentBlockProps['block'] | null> | null;

  return (
    <ContentGroup $vertical={layout !== 'grid'}>
      <h2>
        {heading}
        {helpText && <PopoverTip content={helpText} identifier={section} />}
      </h2>
      <Row>
        {renderableBlocks?.map((block, index) => {
          if (!block) return null;
          const meta = 'meta' in block ? block.meta : null;
          return (
            <Col md={layout === 'grid' ? 4 : 12} key={`${block.field}-${index}`} className="mb-3">
              <RestrictedBlockWrapper
                isRestricted={meta?.restricted ?? false}
                isHidden={meta?.hidden ?? false}
              >
                <ActionContentBlock
                  block={block}
                  action={action}
                  section={section}
                  pageId={pageId}
                />
              </RestrictedBlockWrapper>
            </Col>
          );
        })}
      </Row>
    </ContentGroup>
  );
}

type ActionContentProps = {
  action: ActionContentAction;
  extraPlanData: NonNullable<ActionDetailsQuery['plan']>;
  testId?: string;
  pdfExportConfigured?: boolean;
};

function ActionContent(props: ActionContentProps) {
  const { action, extraPlanData, testId, pdfExportConfigured } = props;
  const plan = usePlan();
  const theme = useTheme();
  const router = useRouter();
  const t = useTranslations();
  const tAction = useTermTranslations();
  const { setLoading } = useWorkflowSelector();

  useEffect(() => {
    setLoading(false);
  }, [action, setLoading]);

  useEffect(() => {
    // Only report this misconfiguration on real deployments; it's noise in
    // development, CI, testing, preview and wip environments.
    const isRealDeployment = deploymentType === 'production' || deploymentType === 'staging';
    if (plan.features.enableActionPdfExportInPublicUi && !pdfExportConfigured && isRealDeployment) {
      captureMessage(
        'Plan has enableActionPdfExportInPublicUi enabled but the PDF export service is not configured',
        'error'
      );
    }
  }, [plan.features.enableActionPdfExportInPublicUi, pdfExportConfigured]);

  useHotkeys(
    'ctrl+left, ctrl+right',
    (ev) => {
      if (!action) return;
      const next = ev.code == 'ArrowLeft' ? action.previousAction : action.nextAction;
      if (!next) {
        return;
      }
      const { href, as } = getActionLinkProps(next.identifier);
      router.push(href, as);
    },
    {},
    [action, router]
  );
  // Null in plans without an action list page, which leaves no content blocks
  const actionListPage = extraPlanData.actionListPage;

  const actionState = 'live';
  // TODO: plug in action state from backend here. "draft" would display a banner

  const { emissionScopes } = action;
  const actionImage = getActionImage(plan, action);

  const hasPhases = plan.actionImplementationPhases.length > 0;

  // Show completion progress bar if at least one related indicator is marked in admin
  const showCompletionProgress = (action.relatedIndicators ?? []).some(
    (rel) => rel?.indicatesActionProgress === true
  );

  // Full width IndicatorCausalChainBlock can only be rendered in the bottom of the page
  // so we do not use it in streamfield layout
  type DetailBlock = NonNullable<NonNullable<typeof actionListPage>['detailsMainTop']>[number];
  const isIndicatorCausalChainBlock = (block: DetailBlock) =>
    block?.__typename === 'IndicatorCausalChainBlock';
  const detailsCombined = (actionListPage?.detailsMainTop ?? []).concat(
    actionListPage?.detailsMainBottom ?? []
  );
  const showIndicatorCausalChainBlock =
    action?.relatedIndicators.length > 0 && detailsCombined?.some(isIndicatorCausalChainBlock);

  const makeComponents = useCallback(
    (section: SectionIdentifier) => {
      const blocks = actionListPage?.[section];
      if (!actionListPage || !blocks) return null;

      const allSections: JSX.Element[] = [];
      let previousSectionBlock: undefined | (typeof blocks)[0];
      let groupedBlocks: ActionContentBlockProps['block'][] = [];
      const staticProps = {
        action,
        section,
        pageId: actionListPage.id,
      };

      function emitGroupedBlocks() {
        if (!groupedBlocks.length) return;
        allSections.push(
          <ActionContentBlockGroup
            key={`group-${groupedBlocks[0].field}-${allSections.length}`}
            blocks={groupedBlocks}
            {...staticProps}
          />
        );
        previousSectionBlock = undefined;
        groupedBlocks = [];
      }

      const automaticallyGroupedBlockTypes = [
        'ActionContentAttributeTypeBlock',
        'ActionContentCategoryTypeBlock',
      ];

      for (const [blockIndex, block] of blocks.entries()) {
        if (previousSectionBlock && block.__typename !== previousSectionBlock.__typename) {
          emitGroupedBlocks();
        }

        // some blocks get special treatment so that they can be grouped together
        if (automaticallyGroupedBlockTypes.includes(block.__typename)) {
          previousSectionBlock = block;
          groupedBlocks.push(block);
        } else {
          allSections.push(
            <RestrictedBlockWrapper
              key={`${block.field}-${blockIndex}`}
              isRestricted={('meta' in block && block.meta?.restricted) ?? false}
              isHidden={('meta' in block && block.meta?.hidden) ?? false}
            >
              <ActionContentBlock block={block} {...staticProps} />
            </RestrictedBlockWrapper>
          );
        }
      }
      emitGroupedBlocks();
      return allSections;
    },
    [actionListPage, action]
  );

  // If the change log message block has been added hide the legacy information updated at
  const showLegacyLastUpdated = useMemo(() => {
    if (!plan.features.enableChangeLog) {
      return true;
    }

    const allBlocks = [
      ...(actionListPage?.detailsAside ?? []),
      ...(actionListPage?.detailsMainBottom ?? []),
      ...(actionListPage?.detailsMainTop ?? []),
    ];

    return !allBlocks.find((block) => block.__typename === 'ChangeLogMessageBlock');
  }, [actionListPage, plan.features.enableChangeLog]);

  return (
    <div data-testid={testId}>
      <ActionHero
        matchingVersion={action.workflowStatus?.matchingVersion ?? null}
        updatedAt={action.updatedAt}
        categories={action.categories}
        previousAction={action.previousAction}
        nextAction={action.nextAction}
        identifier={plan.hideActionIdentifiers ? undefined : action.identifier}
        name={action.hyphenatedName}
        image={actionImage}
        imageCredit={actionImage?.imageCredit}
        imageTitle={actionImage?.title}
        altText={actionImage?.altText}
        imageAlign={getBgImageAlignment(actionImage)}
        primaryOrg={action.primaryOrg}
        state={actionState}
      />
      <StyledContentGrid>
        <StyledMainTop>
          {hasPhases && (
            <ActionSection>
              <ActionContentProgressContainer action={action} />
            </ActionSection>
          )}

          <div className="action-main-top">{makeComponents('detailsMainTop')}</div>

          {action.statusUpdates.length > 0 && (
            <SolidSection>
              <Row>
                <Col>
                  <SectionHeader>{t('action-status-updates')}</SectionHeader>
                </Col>
              </Row>
              <ActionUpdatesList id={action.id} />
            </SolidSection>
          )}
        </StyledMainTop>

        <StyledMainBottom>{makeComponents('detailsMainBottom')}</StyledMainBottom>

        <StyledAside>
          <h2 className="visually-hidden">{t('action-meta-header')}</h2>

          {action.impact && (
            <ActionSection>
              <SideHeader>{t('action-impact')}</SideHeader>
              <ActionImpact
                name={action.impact.name}
                identifier={action.impact.identifier}
                max={getMaxImpact(plan) ?? undefined}
              />
            </ActionSection>
          )}

          {showCompletionProgress && (!hasPhases || (action.completion ?? 0) > 0) && (
            <ActionSection>
              <SideHeader>{t('action-completion-percentage')}</SideHeader>
              {(action.completion ?? 0) > 0 && (
                <strong>
                  {action.completion}% {t('action-percent-ready')}
                </strong>
              )}
              <ActionStatus
                plan={plan}
                statusSummary={action.statusSummary}
                color={action.color}
                completion={action.completion}
                showProgressBar={showCompletionProgress}
              />
            </ActionSection>
          )}

          {makeComponents('detailsAside')}

          {emissionScopes?.length ? (
            <ActionSection>
              <SideHeader>{t('emission-scopes')}</SideHeader>
              {emissionScopes.map((item) => (
                <EmissionScopeIcon
                  key={item.id}
                  category={item}
                  color={theme.brandDark}
                  size="2em"
                />
              ))}
            </ActionSection>
          ) : null}
          {(action.supersededBy ?? action.supersededActions.length > 0) && (
            <ActionSection>
              <ActionVersionHistory action={action} />
            </ActionSection>
          )}
          {showLegacyLastUpdated && <LegacyUpdatedAt date={action.updatedAt} />}
          {plan.features.enableActionPdfExportInPublicUi && pdfExportConfigured && (
            <ActionSection>
              <ExportActionPdfButton />
            </ActionSection>
          )}
        </StyledAside>
      </StyledContentGrid>

      {showIndicatorCausalChainBlock && (
        <div>
          <Container>
            <Row>
              <Col sm="12">
                <SectionHeader>{tAction('action-what-effect-this-has')}</SectionHeader>
              </Col>
            </Row>
          </Container>
          <IndicatorCausalVisualisation actionId={action.id} />
        </div>
      )}
      {theme.settings?.actionView?.showPaginationBottom && (
        <Container>
          <Row>
            <Col sm="12" className="mb-5">
              <ActionPager nextAction={action.nextAction} previousAction={action.previousAction} />
            </Col>
          </Row>
        </Container>
      )}
    </div>
  );
}

export default ActionContent;
