import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';

import type { CommonContentBlockProps } from '@/common/blocks.types';
import ActionHighlightsList from '@/components/actions/ActionHighlightsList';
import { Container } from '@/components/common/layout/LayoutGrid';
import { usePlan } from '@/context/plan';

import { getReadableThemeTextColor, getSectionColors } from './colorUtils';

const getBackgroundColor = (theme: Theme) =>
  getSectionColors(theme, 'actionHighlights').background || theme.neutralLight;

const ActionsSection = styled.div`
  background-color: ${({ theme }) => getBackgroundColor(theme)};
  position: relative;
  padding: var(--block-padding-bottom) 0 var(--block-padding-bottom);
  color: ${({ theme }) =>
    getSectionColors(theme, 'actionHighlights').color ||
    getReadableThemeTextColor(
      getBackgroundColor(theme),
      theme.themeColors.black,
      theme.themeColors.white
    )};

  .container {
    text-align: center;
  }
`;

const ActionHighlightsBlock = ({ id = '' }: CommonContentBlockProps) => {
  const plan = usePlan();

  return (
    <ActionsSection id={id} className="actions-section">
      <Container>
        <ActionHighlightsList plan={plan} />
      </Container>
    </ActionsSection>
  );
};

export default ActionHighlightsBlock;
