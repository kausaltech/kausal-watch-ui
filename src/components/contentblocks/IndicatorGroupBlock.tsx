import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';
import { useTranslations } from 'next-intl';

import type { StreamFieldFragment } from '@/common/__generated__/graphql';
import { SiteGeneralContentIndicatorTerm } from '@/common/__generated__/graphql';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { IndicatorLink, IndicatorListLink } from '@/common/links';
import { PlanTermConcept } from '@/common/terms';
import Button from '@/components/common/Button';
import Icon from '@/components/common/Icon';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import IndicatorHighlightCard from '@/components/indicators/IndicatorHighlightCard';
import IndicatorVisualisation from '@/components/indicators/IndicatorVisualisation';
import { usePlan } from '@/context/plan';
import { SectionHeader } from './ActionListBlock';
import { getReadableThemeTextColor, getSectionColors } from './colorUtils';

// Older themes lack the indicatorGroup settings
const getBackgroundColor = (theme: Theme) =>
  getSectionColors(theme, 'indicatorGroup').background || theme.neutralLight;

const IndicatorGraphSection = styled.div`
  background-color: ${({ theme }) => getBackgroundColor(theme)};
  padding: ${(props) => props.theme.spaces.s300} 0;
  /* --footer-clearance is set when the block ends the page */
  padding-bottom: max(${(props) => props.theme.spaces.s300}, var(--footer-clearance, 0px));
  color: ${({ theme }) =>
    getReadableThemeTextColor(
      getBackgroundColor(theme),
      theme.themeColors.black,
      theme.themeColors.white
    )};

  h2 {
    text-align: center;
    margin-bottom: ${(props) => props.theme.spaces.s300};
  }
`;

const IndicatorGroupHeader = styled(SectionHeader)`
  color: ${({ theme }) =>
    getReadableThemeTextColor(
      getBackgroundColor(theme),
      theme.headingsColor,
      theme.themeColors.white
    )};
`;

const IndicatorContainer = styled.div`
  flex: 1 1 auto;
  background-color: ${(props) => props.theme.themeColors.white};
  padding: ${(props) => props.theme.spaces.s100};
  border-radius: ${(props) => props.theme.cardBorderRadius};
  h3 {
    font-size: ${(props) => props.theme.fontSizeBase};
  }
`;

type IndicatorGroupBlock = Extract<StreamFieldFragment, { __typename: 'IndicatorGroupBlock' }>;
type IndicatorGroupItems = NonNullable<IndicatorGroupBlock['indicators']>;
type IndicatorBlockItem = Extract<
  NonNullable<IndicatorGroupItems[number]>,
  { __typename: 'IndicatorBlock' }
>;
type IndicatorGroupItem = IndicatorBlockItem;

type IndicatorItemProps = {
  indicator: NonNullable<IndicatorGroupItem['indicator']>;
  display: IndicatorGroupItem['style'];
  linkToPage?: boolean;
};

function IndicatorItem(props: IndicatorItemProps) {
  const { indicator, display, linkToPage = true } = props;
  if (display === 'graph')
    return (
      <Col className="mb-4 d-flex align-items-stretch" lg={{ size: 8 }}>
        <IndicatorContainer>
          {linkToPage ? (
            <IndicatorLink id={indicator.id}>
              <h3>
                {indicator.name}
                <Icon.ArrowRight color="" />
              </h3>
            </IndicatorLink>
          ) : (
            <h3>{indicator.name}</h3>
          )}
          <IndicatorVisualisation indicatorId={indicator.id} />
        </IndicatorContainer>
      </Col>
    );

  return (
    <Col md={6} xl={4} className="mb-4 d-flex align-items-stretch">
      <IndicatorHighlightCard
        level={indicator.level}
        objectid={indicator.id}
        name={indicator.name}
        value={indicator.latestValue?.value}
        unit={indicator.unit.name}
      />
    </Col>
  );
}

const StyledColCentered = styled(Col)`
  display: flex;
  justify-content: center;
`;

const StyledRow = styled(Row)`
  margin-top: ${(props) => props.theme.spaces.s200};
  align-items: stretch;
`;

type Props = {
  id?: string;
  title?: string;
  indicators: IndicatorGroupItems;
};

// TODO: Format as list for a11y
export default function IndicatorGroupBlock(props: Props) {
  const { id = '', title, indicators } = props;
  const t = useTranslations();
  const plan = usePlan();
  const tIndicator = useTermTranslations(PlanTermConcept.Indicator);

  const displayHeader = title === '-' ? null : title || tIndicator('indicators');

  const buttonLabel =
    plan.generalContent.indicatorTerm === SiteGeneralContentIndicatorTerm.Measure
      ? t('see-all-measures')
      : t('see-all-indicators');

  const hasIndicatorsPage =
    plan.mainMenu?.items.findIndex(
      (menuItem) =>
        menuItem?.__typename === 'PageMenuItem' &&
        menuItem?.page?.__typename === 'IndicatorListPage'
    ) !== -1;

  const openIndicatorsInModal = plan.features.indicatorsOpenInModal === true;

  const showSeeAllIndicatorsButton = hasIndicatorsPage && !openIndicatorsInModal;

  return (
    <IndicatorGraphSection id={id}>
      <Container>
        {displayHeader ? (
          <Row>
            <Col>
              <IndicatorGroupHeader>{displayHeader}</IndicatorGroupHeader>{' '}
            </Col>
          </Row>
        ) : null}
        <StyledRow className="justify-content-center">
          {indicators
            .filter(
              (
                item
              ): item is IndicatorBlockItem & {
                indicator: NonNullable<IndicatorBlockItem['indicator']>;
              } => item !== null && item.__typename === 'IndicatorBlock' && item.indicator !== null
            )
            .map((item) => (
              <IndicatorItem
                indicator={item.indicator}
                display={item.style}
                key={item.indicator.id}
                linkToPage={hasIndicatorsPage}
              />
            ))}
        </StyledRow>
        {showSeeAllIndicatorsButton && (
          <Row>
            <StyledColCentered>
              <IndicatorListLink>
                <Button color="primary">
                  {buttonLabel} <Icon.ArrowRight />
                </Button>
              </IndicatorListLink>
            </StyledColCentered>
          </Row>
        )}
      </Container>
    </IndicatorGraphSection>
  );
}
