import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';
import { useTranslations } from 'next-intl';

import { IndicatorLink } from '@/common/links';
import Icon from '@/components/common/Icon';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import IndicatorVisualisation from '@/components/indicators/IndicatorVisualisation';
import { getReadableThemeTextColor, getSectionColors } from './colorUtils';

// Older themes lack the indicatorGroup settings
const getBackgroundColor = (theme: Theme) =>
  getSectionColors(theme, 'indicatorGroup').background || theme.neutralLight;

const IndicatorGraphSection = styled.div`
  background-color: ${({ theme }) => getBackgroundColor(theme)};
  padding: ${(props) => props.theme.spaces.s300};
  /* --footer-clearance is set when the block ends the page */
  padding-bottom: max(${(props) => props.theme.spaces.s300}, var(--footer-clearance, 0px));
  color: ${({ theme }) =>
    getReadableThemeTextColor(
      getBackgroundColor(theme),
      theme.themeColors.black,
      theme.themeColors.white
    )};
`;

const IndicatorItem = (props: { indicator: string; indicatorCount: number }) => {
  const { indicator, indicatorCount } = props;
  const t = useTranslations();
  const singleIndicator = indicatorCount === 1;
  const showLink = false;

  return (
    <Col className="mb-5" lg={{ size: singleIndicator ? 8 : 6, offset: singleIndicator ? 2 : 0 }}>
      <IndicatorVisualisation indicatorId={indicator} showTitle />
      {showLink && (
        <div className="mt-2 text-right">
          <IndicatorLink id={indicator}>
            {t('read-more')}
            <Icon.ArrowRight />
          </IndicatorLink>
        </div>
      )}
    </Col>
  );
};

const RelatedIndicatorsblock = (props: { id?: string; indicators: { id: string }[] }) => {
  const { id = '', indicators } = props;
  return (
    <IndicatorGraphSection id={id}>
      <Container>
        <Row className="align-items-end">
          {indicators?.map((item) => (
            <IndicatorItem indicator={item.id} key={item.id} indicatorCount={indicators.length} />
          ))}
        </Row>
      </Container>
    </IndicatorGraphSection>
  );
};

export default RelatedIndicatorsblock;
