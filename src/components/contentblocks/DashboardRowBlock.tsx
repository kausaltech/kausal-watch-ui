import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';

import { transientOptions } from '@common/themes/styles/styled';

import type { StreamFieldFragment } from '@/common/__generated__/graphql';
import { IndicatorLink } from '@/common/links';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import IndicatorVisualizationBlock from '@/components/indicators/IndicatorVisualizationBlock';

import Card from '../common/Card';
import RichText from '../common/RichText';
import { SectionHeader } from './ActionListBlock';
import { getReadableThemeTextColor, hasLowContrast } from './colorUtils';

const DashboardRowSection = styled.div<{ $isFirst: boolean; $isLast: boolean }>`
  background-color: ${(props) => props.theme.section.dashboardRowBlock.background};
  color: ${(props) => props.theme.section.dashboardRowBlock.color};
  position: relative;
  padding-top: ${({ $isFirst }) => ($isFirst ? 'var(--block-padding-top)' : 0)};
  padding-bottom: ${({ $isLast }) => ($isLast ? 'var(--block-padding-bottom)' : 0)};
`;

const DashboardSectionHeader = styled(SectionHeader, transientOptions)<{ $isFirst: boolean }>`
  /* Default colors in theme are derived from other variables so we still need to check for contrast */
  color: ${({ theme }) =>
    getReadableThemeTextColor(
      theme.section.dashboardRowBlock.background,
      theme.section.dashboardRowBlock.color,
      theme.themeColors.white
    )};
  padding-top: ${({ $isFirst }) => ($isFirst ? 0 : 'calc(var(--block-header-margin-bottom) * 1.5)')};
  padding-bottom: var(--block-header-margin-bottom);
  margin-bottom: 0;
`;

// Extract the DashboardRowBlock fragment type from the union
type DashboardRowBlockFragment = Extract<StreamFieldFragment, { __typename: 'DashboardRowBlock' }>;
// Get the element type of the blocks array
export type DashboardBlock = NonNullable<DashboardRowBlockFragment['blocks']>[number];

type DashboardHeaderBlock = {
  __typename?: 'DashboardHeaderBlock';
  text?: string | null;
};

const isDashboardHeaderBlock = (
  block: DashboardBlock
): block is DashboardBlock & DashboardHeaderBlock =>
  (block as { __typename?: string }).__typename === 'DashboardHeaderBlock';

const isDashboardCardBlock = (block: DashboardBlock): boolean => !isDashboardHeaderBlock(block);

interface DashboardRowBlockProps extends Omit<DashboardRowBlockFragment, 'rawValue'> {
  blocks: DashboardBlock[];
  isFirst: boolean;
  isLast: boolean;
}

/* Cards stack on narrow screens, go two per row on medium screens and only
 * split into the full number of columns once there's room for them. */
function getColumnProps(cardCount: number) {
  switch (cardCount) {
    case 1:
      return {};
    case 2:
      return { md: 6 };
    case 3:
      return { md: 6, lg: 4 };
    case 4:
      return { md: 6, xl: 3 };
    default:
      return { md: 6, lg: Math.max(Math.floor(12 / cardCount), 3) };
  }
}

const StyledRow = styled(Row)`
  padding-bottom: ${({ theme }) => theme.spaces.s200};
  --bs-gutter-y: ${({ theme }) => theme.spaces.s200};
  --bs-gutter-x: ${({ theme }) => theme.spaces.s200};
`;

/* Style richtext content slightly smaller on dashboard cards*/
const StyledCard = styled(Card)`
  height: 100%;
  display: flex;
  flex-direction: column;

  .card-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding-bottom: ${({ theme }) => theme.spaces.s200};
  }

  &.outline {
    ${({ theme }) =>
      hasLowContrast(theme.section.dashboardRowBlock.background, theme.themeColors.white) &&
      `
        /* Improve card contrast when the dashboard background is nearly the same as the card. */
        border-width: 1px;
        border-color: ${theme.neutralLight};
      `}
  }

  h2 {
    font-size: ${({ theme }) => theme.fontSizeLg};
  }

  h3 {
    font-size: ${({ theme }) => theme.fontSizeMd};
  }
`;

const StyledLink = styled(IndicatorLink)`
  margin-top: auto;
  padding-top: ${({ theme }) => theme.spaces.s200};
  align-self: flex-end;
  font-size: ${({ theme }) => theme.fontSizeSm};
  text-decoration: none;
  color: ${({ theme }) => theme.linkColor};

  &:hover {
    text-decoration: underline;
    color: ${({ theme }) => theme.linkColor};
  }
`;

/* RichText strips the bottom margin of its last element, so space the help text from the chart */
const HelpText = styled(RichText)`
  margin-bottom: ${({ theme }) => theme.spaces.s100};
`;

function getBlockComponent(block: DashboardBlock) {
  switch (block.__typename) {
    case 'DashboardHeaderBlock':
      return null;
    case 'DashboardParagraphBlock':
      return block.text ? <RichText html={block.text} /> : null;
    case 'DashboardIndicatorSummaryBlock':
    case 'DashboardIndicatorPieChartBlock':
    case 'DashboardIndicatorLineChartBlock':
    case 'DashboardIndicatorBarChartBlock':
    case 'DashboardIndicatorAreaChartBlock':
      return <IndicatorVisualizationBlock block={block} />;
    default:
      return null;
  }
}

const DashboardCardContents = ({ block }: { block: DashboardBlock }) => {
  const isSummaryBlock = block.blockType === 'DashboardIndicatorSummaryBlock';
  const title = !isSummaryBlock && 'indicator' in block ? block.indicator?.name : undefined;
  const helpText = !isSummaryBlock && 'helpText' in block ? block.helpText : undefined;

  const component = getBlockComponent(block);

  return (
    <>
      {!!title && <h2>{title}</h2>}
      {!!helpText && <HelpText html={helpText} />}
      {component}
    </>
  );
};

const DashboardRowBlock = ({ id, blocks, isFirst, isLast }: DashboardRowBlockProps) => {
  const t = useTranslations();
  const headerBlock = blocks.find(isDashboardHeaderBlock);
  const cardBlocks = blocks.filter(isDashboardCardBlock);
  const columnProps = getColumnProps(cardBlocks.length);
  // Blocks that show a single indicator link to its full data
  const indicatorBlockTypes = [
    'DashboardIndicatorSummaryBlock',
    'DashboardIndicatorPieChartBlock',
    'DashboardIndicatorLineChartBlock',
    'DashboardIndicatorBarChartBlock',
    'DashboardIndicatorAreaChartBlock',
  ];

  return (
    <DashboardRowSection id={id ?? undefined} $isFirst={isFirst} $isLast={isLast}>
      <Container>
        {headerBlock?.text ? (
          <DashboardSectionHeader $isFirst={isFirst}>{headerBlock.text}</DashboardSectionHeader>
        ) : null}
        {cardBlocks.length > 0 && (
          <StyledRow>
            {cardBlocks.map((block, index) => {
              const { blockType } = block;
              const indicatorId =
                indicatorBlockTypes.includes(blockType) && 'indicator' in block && block.indicator
                  ? block.indicator.id
                  : undefined;

              const blockId = 'id' in block && block.id ? block.id : `${block.blockType}-${index}`;
              return (
                <Col key={blockId} {...columnProps}>
                  <StyledCard outline>
                    <DashboardCardContents block={block} />
                    {indicatorId && <StyledLink id={indicatorId}>{t('see-full-data')}</StyledLink>}
                  </StyledCard>
                </Col>
              );
            })}
          </StyledRow>
        )}
      </Container>
    </DashboardRowSection>
  );
};

export default DashboardRowBlock;
