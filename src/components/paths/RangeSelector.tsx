import { useState } from 'react';

import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';
import { Range, getTrackBackground } from 'react-range';

import Button from '@/components/common/Button';
import Icon from '@/components/common/Icon';

const SectionWrapper = styled.div`
  display: flex;
  min-width: 320px;
  padding: 0.75rem 0;
`;

const RangeWrapper = styled.div`
  display: flex;
  flex: 0 1 150px;
  margin: 0 0.5rem;
`;

const YearDescription = styled.div`
  font-size: 0.75rem;
  line-height: 1;
`;

const ActiveYear = styled.div`
  font-size: 1rem;
  font-weight: 700;
  line-height: 1;
`;

const ActiveYearDisplay = styled.div`
  flex: 0 1 100px;
  margin: 0;
  padding: 0.25rem 0 0.25rem;
  text-align: center;
`;

const Thumb = styled.div`
  height: 28px;
  width: 28px;
  border-radius: 14px;
  background-color: ${({ theme }) => theme.brandDark};
  display: flex;
  justify-content: center;
  align-items: center;

  &:focus {
    box-shadow: 0 0 0 0.25rem ${(props) => props.theme.inputBtnFocusColor};
  }
`;

const StyledButtonToggle = styled(Button)`
  color: ${(props) => props.theme.graphColors.grey050};
  font-weight: ${({ theme }) => theme.fontWeightNormal};
  padding: 0.25rem 0.5rem;

  &:focus {
    box-shadow: 0 0 0 0.25rem ${(props) => props.theme.inputBtnFocusColor};
  }
`;

type RangeSelectorProps = {
  min: number;
  max: number;
  referenceYear: number | null;
  value: [number, number];
  onChange: (range: [number, number]) => void;
};

const RangeSelector = ({ min, max, referenceYear, value, onChange }: RangeSelectorProps) => {
  const t = useTranslations();
  const theme = useTheme();
  const [start, end] = value;
  // The user can unlock the start year even when the reference year equals min.
  const [locked, setLocked] = useState(start === referenceYear);
  const referenceYearActive = locked && start === referenceYear;
  const values = referenceYearActive ? [end] : value;
  const sliderMin = referenceYearActive ? start : min;

  const toggleReferenceYear = () => {
    if (referenceYear === null) return;
    setLocked(!referenceYearActive);
    if (!referenceYearActive) onChange([referenceYear, Math.max(referenceYear, end)]);
  };

  return (
    <SectionWrapper>
      <ActiveYearDisplay>
        <YearDescription>{t('comparison-year')}</YearDescription>
        <ActiveYear>{start}</ActiveYear>
        {referenceYear !== null && (
          <StyledButtonToggle
            variant="text"
            size="small"
            aria-pressed={referenceYearActive}
            onClick={toggleReferenceYear}
          >
            {referenceYearActive ? (
              <span>
                <Icon name="pencil" />
                {` ${t('edit')}`}
              </span>
            ) : (
              <span>
                <Icon name="version" /> {referenceYear}
              </span>
            )}
          </StyledButtonToggle>
        )}
      </ActiveYearDisplay>
      <RangeWrapper>
        <Range
          key={values.length}
          step={1}
          min={sliderMin}
          max={max}
          values={values}
          onChange={([first, second]) =>
            onChange(referenceYearActive ? [start, first] : [first, second])
          }
          renderTrack={({ props, children }) => (
            <div
              onMouseDown={props.onMouseDown}
              onTouchStart={props.onTouchStart}
              style={{
                ...props.style,
                height: '36px',
                display: 'flex',
                width: '100%',
              }}
            >
              <div
                ref={props.ref}
                style={{
                  height: '5px',
                  width: '100%',
                  borderRadius: '4px',
                  background: getTrackBackground({
                    values,
                    colors: referenceYearActive
                      ? [theme.brandDark, theme.graphColors.grey030]
                      : [theme.graphColors.grey030, theme.brandDark, theme.graphColors.grey030],
                    min: sliderMin,
                    max,
                  }),
                  alignSelf: 'center',
                }}
              >
                {children}
              </div>
            </div>
          )}
          renderThumb={({ props: { key, ...props }, index }) => {
            const isStart = !referenceYearActive && index === 0;
            return (
              <Thumb
                key={key}
                {...props}
                aria-label={t(isStart ? 'comparison-year' : 'target-year')}
              >
                <Icon
                  name={isStart ? 'caret-right' : 'caret-left'}
                  color={theme.graphColors.grey000}
                />
              </Thumb>
            );
          }}
        />
      </RangeWrapper>
      <ActiveYearDisplay>
        <YearDescription>{t('target-year')}</YearDescription>
        <ActiveYear>{end}</ActiveYear>
      </ActiveYearDisplay>
    </SectionWrapper>
  );
};

export default RangeSelector;
