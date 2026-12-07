import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';
import { useTranslations } from 'next-intl';
import { readableColor } from 'polished';

import { titleHyphenation } from '@common/themes/styles/hyphenation';

import { getActionTermContext, getIndicatorTermContext } from '@/common/i18n';
import { IndicatorLink } from '@/common/links';
import useNumberFormatter from '@/common/numbers';
import { cardHoverShadow, cardRestingShadow } from '@/components/common/Card';
import { Card, CardBody, CardImgOverlay, CardTitle } from '@/components/common/CardParts';
import { getSectionCardTextColor, getSectionColors } from '@/components/contentblocks/colorUtils';
import { usePlan } from '@/context/plan';

import { getIndicatorTranslation } from './IndicatorCard';

const getCardTextColor = (theme: Theme) =>
  getSectionCardTextColor(theme, 'indicatorHighlights', theme.neutralDark);

const IndicatorType = styled.div`
  margin-bottom: 0.5em;
  text-align: left;
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  color: ${({ theme }) => getCardTextColor(theme)};

  @media print {
    color: ${(props) => props.theme.neutralDark};
  }
`;

const IndicatorBg = styled.div<{ $level?: string | null }>`
  height: ${(props) => props.theme.spaces.s600};
  background-color: ${({ theme, $level }) => {
    switch ($level) {
      case 'action':
        return theme.actionColor;
      case 'operational':
        return theme.graphColors.blue070;
      case 'tactical':
        return theme.graphColors.blue030;
      case 'strategic':
      default:
        return theme.graphColors.blue010;
    }
  }};
`;

const StyledCard = styled(Card)`
  width: 100%;
  background-color: ${({ theme }) =>
    getSectionColors(theme, 'indicatorHighlights').cardBackground || theme.themeColors.white};
  transition: all 0.5s ease;
  border-width: ${(props) => props.theme.cardBorderWidth};
  border-radius: ${(props) => props.theme.cardBorderRadius};
  overflow: hidden;
  box-shadow: ${({ theme }) => cardRestingShadow(theme)};
  a {
    color: ${({ theme }) => getCardTextColor(theme)};
  }
  &:hover {
    transform: translateY(-5px);
    box-shadow: ${({ theme }) => cardHoverShadow(theme)};
  }

  /* Card prints on white */
  @media print {
    background-color: #fff;

    a {
      color: ${(props) => props.theme.neutralDark};
    }
  }
`;

const IndicatorValue = styled.div<{ $level?: string | null }>`
  margin-top: ${(props) => props.theme.spaces.s050};
  font-size: ${(props) => props.theme.fontSizeXl};
  font-weight: ${(props) => props.theme.fontWeightBold};
  line-height: ${(props) => props.theme.lineHeightSm};
  color: ${(props) => {
    switch (props.$level) {
      case 'action':
        return readableColor(props.theme.actionColor);
      case 'operational':
        return readableColor(props.theme.graphColors.blue070);
      case 'tactical':
        return readableColor(props.theme.graphColors.blue030);
      case 'strategic':
      default:
        return readableColor(props.theme.graphColors.blue010);
    }
  }};
`;

const IndicatorUnit = styled.span`
  margin-left: 0.25em;
  font-size: ${(props) => props.theme.fontSizeSm};
`;

const StyledCardTitle = styled(CardTitle)`
  margin-bottom: 0;
  font-size: ${(props) => props.theme.fontSizeMd};
  color: ${({ theme }) => getCardTextColor(theme)};
  text-align: left;
  ${titleHyphenation}

  @media print {
    color: ${(props) => props.theme.neutralDark};
  }
`;

type IndicatorHighlightCardProps = {
  level: string | null | undefined;
  objectid: string;
  name: string;
  value?: number;
  unit?: string;
};

function IndicatorHighlightCard({
  level,
  objectid,
  name,
  value,
  unit = '',
}: IndicatorHighlightCardProps) {
  const t = useTranslations();
  const plan = usePlan();
  const formatNumber = useNumberFormatter();
  // FIXME: It sucks that we only use the context for the translation key 'action'
  const indicatorType =
    level === 'action'
      ? t('action', getActionTermContext(plan))
      : getIndicatorTranslation(level ?? null, t, getIndicatorTermContext(plan));

  return (
    <StyledCard>
      <IndicatorLink id={objectid} prefetch={false}>
        <IndicatorBg $level={level} />
        <CardImgOverlay>
          <IndicatorValue $level={level} className="action-number">
            {typeof value === 'number' ? formatNumber(value) : '-'}
            <IndicatorUnit>{unit === 'no unit' ? '' : unit}</IndicatorUnit>
          </IndicatorValue>
        </CardImgOverlay>
      </IndicatorLink>
      <CardBody>
        <IndicatorType>{indicatorType}</IndicatorType>
        <IndicatorLink id={objectid}>
          <StyledCardTitle as="h3">{name}</StyledCardTitle>
        </IndicatorLink>
      </CardBody>
    </StyledCard>
  );
}

export default IndicatorHighlightCard;
