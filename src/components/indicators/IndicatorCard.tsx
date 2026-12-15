import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';
import { readableColor } from 'polished';

import { titleHyphenation } from '@common/themes/styles/hyphenation';
import { transientOptions } from '@common/themes/styles/styled';

import dayjs from '@/common/dayjs';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { IndicatorLink } from '@/common/links';
import useNumberFormatter from '@/common/numbers';
import { PlanTermConcept, type TermTranslator } from '@/common/terms';
import { Card, CardBody, CardTitle } from '@/components/common/CardParts';

const IndicatorValueDisplay = styled.div`
  margin-top: 1em;
  font-weight: ${(props) => props.theme.fontWeightBold};
`;

const IndicatorValues = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spaces.s150};
`;

const IndicatorValueType = styled.div`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  font-weight: ${(props) => props.theme.fontWeightNormal};
`;

const IndicatorValueUnit = styled.span`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  font-weight: ${(props) => props.theme.fontWeightNormal};
`;

const IndicatorValueTime = styled.div`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  font-weight: ${(props) => props.theme.fontWeightNormal};
`;

const StyledIndicatorLink = styled(IndicatorLink)`
  color: inherit;

  &:hover {
    color: inherit;
    text-decoration: none;
  }
`;

const StyledIndicator = styled(Card, transientOptions)<{
  $level: string | null;
  $disabled?: boolean | null;
}>`
  hyphens: manual;
  line-height: ${(props) => props.theme.lineHeightSm};
  border: 0;
  border-radius: ${(props) => props.theme.cardBorderRadius};

  color: ${(props) => {
    switch (props.$level) {
      case 'action':
        return readableColor(props.theme.actionColor);
      case 'operational':
        return props.theme.themeColors.white;
      case 'tactical':
        return props.theme.themeColors.black;
      case 'strategic':
        return props.theme.themeColors.black;
      case 'unspecified':
        return props.theme.themeColors.black;
      default:
        return props.theme.themeColors.black;
    }
  }};
  background-color: ${(props) => {
    if (props.$disabled) return props.theme.graphColors.grey050;
    switch (props.$level) {
      case 'action':
        return props.theme.actionColor;
      case 'operational':
        return props.theme.graphColors.blue070;
      case 'tactical':
        return props.theme.graphColors.blue030;
      case 'strategic':
        return props.theme.graphColors.blue010;
      case 'unspecified':
        return props.theme.graphColors.grey030;
      default:
        return props.theme.graphColors.grey020;
    }
  }};

  transition: all 0.25s ease;
  &:hover {
    transform: translateY(-5px);
    box-shadow: 4px 4px 8px rgba(82, 90, 101, 0.5);
  }

  @media print {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
`;

const IndicatorType = styled.div`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  margin-bottom: 0.5em;
`;

const IndicatorNumber = styled.span`
  display: block;
`;

const IndicatorTitle = styled(CardTitle)`
  font-weight: ${(props) => props.theme.fontWeightBold};
  ${titleHyphenation}
`;

const formatTime = (date: string, resolution: 'year' | 'month' | 'day') => {
  const time = dayjs(date, 'YYYY-MM-DD');
  let tagVal: string;
  let formattedTime: string;

  if (resolution === 'year') {
    formattedTime = time.format('YYYY');
    tagVal = formattedTime;
  } else if (resolution === 'month') {
    formattedTime = time.format('YYYY-MM');
    tagVal = formattedTime;
  } else {
    formattedTime = time.format('L');
    tagVal = time.format(); // ISO format
  }

  return { formattedTime, tagVal };
};

interface IndicatorValueProps {
  latestValue: string | null;
  date: string;
  unit: string;
  resolution: 'year' | 'month' | 'day';
  goalValue?: string | null;
  goalDate?: string | null;
}

function IndicatorValue({
  latestValue,
  date,
  unit,
  resolution,
  goalValue = null,
  goalDate = null,
}: IndicatorValueProps) {
  const t = useTranslations();

  if (!latestValue) return null;

  return (
    <IndicatorValues>
      <IndicatorValueDisplay>
        <IndicatorValueType>{t('indicator-latest-value')}</IndicatorValueType>
        {latestValue} <IndicatorValueUnit>{unit}</IndicatorValueUnit>
        <IndicatorValueTime>
          <time dateTime={formatTime(date, resolution).tagVal}>
            {formatTime(date, resolution).formattedTime}
          </time>
        </IndicatorValueTime>
      </IndicatorValueDisplay>
      {goalValue && goalDate ? (
        <IndicatorValueDisplay>
          <IndicatorValueType>{t('indicator-goal')}</IndicatorValueType>
          {goalValue} <IndicatorValueUnit>{unit}</IndicatorValueUnit>
          <IndicatorValueTime>
            <time dateTime={formatTime(goalDate, resolution).tagVal}>
              {formatTime(goalDate, resolution).formattedTime}
            </time>
          </IndicatorValueTime>
        </IndicatorValueDisplay>
      ) : null}
    </IndicatorValues>
  );
}

interface CardLinkProps {
  level?: string | null;
  indicatorId: string;
  children: React.ReactNode;
  customHref: string | null;
}

function CardLink(props: CardLinkProps) {
  const { level, indicatorId, children, customHref } = props;

  if (level !== 'action')
    return (
      <StyledIndicatorLink id={indicatorId} viewUrl={customHref}>
        {children}
      </StyledIndicatorLink>
    );
  return <>{children}</>;
}

/** `tIndicator`: a term translator for the indicator concept */
export function getIndicatorTranslation(level: string | null, tIndicator: TermTranslator) {
  switch (level) {
    case 'operational':
      return tIndicator('operational-indicator');
    case 'strategic':
      return tIndicator('strategic-indicator');
    case 'tactical':
      return tIndicator('tactical-indicator');
    default:
      return tIndicator('indicator');
  }
}

export type IndicatorTimeResolution = 'year' | 'month' | 'day';

type IndicatorCardProps = {
  level?: string | null;
  objectid: string;
  name: string;
  number?: number | null;
  latestValue?: {
    value: number;
    date: string;
    unit: string;
  } | null;
  resolution?: IndicatorTimeResolution;
  goalValue?: {
    value: number;
    date: string;
    unit: string;
  } | null;
  disabled?: boolean | null;
  customHref?: string | null;
};

function IndicatorCard({
  level = null,
  objectid,
  name,
  number = null,
  latestValue = null,
  resolution = 'year',
  goalValue = null,
  disabled = false,
  customHref = null,
}: IndicatorCardProps) {
  const tAction = useTermTranslations();
  // FIXME: We use default rounding here, indicator's custom rounding is not available for this component
  const formatNumber = useNumberFormatter();
  const tIndicator = useTermTranslations(PlanTermConcept.Indicator);

  const indicatorType =
    level === 'action' ? tAction('action') : getIndicatorTranslation(level, tIndicator);

  return (
    <CardLink level={level} indicatorId={objectid} customHref={customHref}>
      <StyledIndicator $level={level} $disabled={disabled}>
        <CardBody>
          <div>
            <IndicatorType>{indicatorType}</IndicatorType>
            <IndicatorTitle>
              {number && <IndicatorNumber>{number}</IndicatorNumber>}
              {name}
            </IndicatorTitle>
          </div>
          {latestValue && (
            <IndicatorValue
              latestValue={formatNumber(latestValue.value)}
              date={latestValue.date}
              unit={latestValue.unit}
              resolution={resolution}
              goalValue={goalValue != null ? formatNumber(goalValue.value) : null}
              goalDate={goalValue != null ? goalValue.date : null}
            />
          )}
        </CardBody>
      </StyledIndicator>
    </CardLink>
  );
}

export default IndicatorCard;
