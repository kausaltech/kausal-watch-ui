import styled from '@emotion/styled';

import { type CommonContentBlockProps } from '@/common/blocks.types';
import { Container } from '@/components/common/layout/LayoutGrid';
import IndicatorHighlightsList from '@/components/indicators/IndicatorHighlightsList';
import { usePlan } from '@/context/plan';

import { getSectionColors } from './colorUtils';

const IndicatorsSection = styled.div`
  background-color: ${({ theme }) =>
    getSectionColors(theme, 'indicatorHighlights').background || theme.themeColors.white};
  color: ${({ theme }) =>
    getSectionColors(theme, 'indicatorHighlights').color || theme.neutralDark};
  position: relative;
  padding: ${(props) => props.theme.spaces.s600} 0;

  .container {
    text-align: center;
  }
`;

const IndicatorHighlightsBlock = ({ id = '' }: CommonContentBlockProps) => {
  const plan = usePlan();

  return (
    <IndicatorsSection id={id} className="indicators-section">
      <Container>
        <IndicatorHighlightsList planIdentifier={plan.identifier} />
      </Container>
    </IndicatorsSection>
  );
};

export default IndicatorHighlightsBlock;
