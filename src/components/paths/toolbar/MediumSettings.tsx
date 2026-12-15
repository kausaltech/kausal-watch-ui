import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Fade, Popover } from '@mui/material';
import styled from '@emotion/styled';

import { useReactiveVar } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import { activeGoalVar, yearRangeVar } from '@common/apollo/paths-cache';

import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import GoalSelector from '@/components/paths/GoalSelector';
import RangeSelector from '@/components/paths/RangeSelector';
import ScenarioSelector from '@/components/paths/ScenarioSelector';
import GoalOutcomeBar from '@/components/paths/toolbar/GoalOutcomeBar';
import { usePaths } from '@/context/paths/paths';

const PanelContent = styled.div`
  padding: ${({ theme }) => `${theme.spaces.s150} ${theme.spaces.s050} ${theme.spaces.s050}`};
`;

const PopoverBody = styled.div`
  padding: ${({ theme }) => theme.spaces.s100};
`;

const ButtonLabel = styled.label`
  white-space: nowrap;
  font-size: 0.8rem;
  line-height: 1;
`;

const StyledRow = styled(Row)`
  --bs-gutter-x: ${({ theme }) => theme.spaces.s100};

  ${(props) => props.theme.breakpoints.down('md')} {
    --bs-gutter-x: ${({ theme }) => theme.spaces.s050};
  }
`;

const StyledDropdownCol = styled(Col)`
  display: flex;
  justify-content: stretch;
  align-items: center;

  > div {
    width: 100%;
  }
`;

const StyledOutcomeCol = styled(Col)`
  ${(props) => props.theme.breakpoints.down('md')} {
    display: none;
  }
`;

const StyledButton = styled.button`
  width: 100%;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  font-weight: 400;
  font-size: 0.9rem;
  padding: ${({ theme }) => theme.spaces.s050};
  background-color: ${({ theme }) => theme.themeColors.white};
  border-radius: ${({ theme }) => theme.inputBorderRadius};
  border-width: 0;
  &:focus {
    box-shadow: 0 0 0 0.25rem ${(props) => props.theme.inputBtnFocusColor};
  }
`;

type YearRangeSelectorProps = {
  minYear: number;
  maxYear: number;
  referenceYear: number | null;
  disabled?: boolean;
};

const YearRangeSelector = (props: YearRangeSelectorProps) => {
  const { minYear, maxYear, referenceYear, disabled = false } = props;
  const inputReference = useRef<HTMLDivElement>(null);
  const triggerReference = useRef<HTMLButtonElement | null>(null);

  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const popoverOpen = Boolean(anchorEl);

  useEffect(() => {
    if (disabled) {
      setAnchorEl(null);
      yearRangeVar([minYear, maxYear]);
    }
  }, [disabled, maxYear, minYear]);

  // State of display settings
  // Year range
  const yearRange = useReactiveVar(yearRangeVar) ?? [minYear, maxYear];

  const handleOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    // Return focus to the trigger when the popover closes
    triggerReference?.current?.focus();
  };

  const setTriggerRef = useCallback((node: HTMLButtonElement | null) => {
    triggerReference.current = node;
  }, []);

  const setYearRange = useCallback((newRange: [number, number]) => {
    yearRangeVar(newRange);
  }, []);
  const t = useTranslations();
  const buttonLabel = disabled ? '-' : `${yearRange[0]}–${yearRange[1]}`;
  return (
    <div className="mb-3">
      <ButtonLabel>{t('comparing-years')}</ButtonLabel>
      <StyledButton
        className={`btn btn-light paths-year-range-button ${disabled ? 'disabled' : ''}`}
        aria-expanded={popoverOpen}
        aria-haspopup="dialog"
        ref={setTriggerRef}
        disabled={disabled}
        onClick={handleOpen}
      >
        {buttonLabel}
      </StyledButton>
      <Popover
        disableScrollLock
        open={popoverOpen}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        // Fade avoids Grow's scale transform, which mis-positions react-range thumbs
        slots={{ transition: Fade }}
        // Focus the range selector once the popover has opened
        slotProps={{ transition: { onEntered: () => inputReference?.current?.focus() } }}
      >
        <PopoverBody>
          <div tabIndex={-1} ref={inputReference}>
            <RangeSelector
              min={minYear}
              max={maxYear}
              defaultMin={yearRange[0]}
              defaultMax={yearRange[1]}
              referenceYear={referenceYear}
              handleChange={setYearRange}
            />
          </div>
        </PopoverBody>
      </Popover>
    </div>
  );
};

function getColumnSizes(hasMultipleGoals: boolean) {
  if (hasMultipleGoals) {
    return {
      scenario: { xs: 4, md: 2 },
      yearRange: { xs: 3, md: 2 },
      goal: { xs: 5, md: 3 },
      outcome: { md: 5 },
    };
  }

  return {
    scenario: { xs: 6, md: 3 },
    yearRange: { xs: 6, md: 3 },
    goal: undefined,
    outcome: { md: 6 },
  };
}

const MediumSettings = () => {
  const paths = usePaths();
  const instance = paths?.instance;
  const nrGoals = instance?.goals.length;
  const hasMultipleGoals = nrGoals ? nrGoals > 1 : false;
  const columnSizes = getColumnSizes(hasMultipleGoals);
  const activeGoal = useReactiveVar(activeGoalVar);
  // TODO: This is a hack. We should get this from the backend.
  const goalHasSeparateYears = activeGoal?.separateYears;

  if (!instance) return null;
  return (
    <Container fluid="xl">
      <PanelContent>
        <StyledRow>
          {hasMultipleGoals && (
            <StyledDropdownCol {...columnSizes.goal}>
              <GoalSelector />
            </StyledDropdownCol>
          )}

          <StyledDropdownCol {...columnSizes.yearRange}>
            <YearRangeSelector
              minYear={instance.minimumHistoricalYear}
              maxYear={instance.modelEndYear}
              referenceYear={instance.referenceYear}
              disabled={!!goalHasSeparateYears}
            />
          </StyledDropdownCol>
          <StyledDropdownCol {...columnSizes.scenario}>
            <ScenarioSelector disabled={!!goalHasSeparateYears} />
          </StyledDropdownCol>
          <StyledOutcomeCol className="text-right" {...columnSizes.outcome}>
            {goalHasSeparateYears ? <div /> : <GoalOutcomeBar compact />}
          </StyledOutcomeCol>
        </StyledRow>
      </PanelContent>
    </Container>
  );
};

export default MediumSettings;
