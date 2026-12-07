import { useContext } from 'react';

import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';

import { titleHyphenation } from '@common/themes/styles/hyphenation';

import { getStatusColorForAction } from '@/common/ActionStatusSummary';
import type { CardImageFragment } from '@/common/__generated__/graphql';
import { getBgImageAlignment, getImageSrcSet } from '@/common/images';
import { ActionLink } from '@/common/links';
import { cleanActionStatus } from '@/common/preprocess';
import { actionIdentifierDot } from '@/common/theme-settings';
import ActionStatus from '@/components/actions/ActionStatus';
import Badge from '@/components/common/Badge';
import { cardHoverShadow, cardRestingShadow } from '@/components/common/Card';
import { Card, CardBody, CardTitle } from '@/components/common/CardParts';
import Icon from '@/components/common/Icon';
import { getSectionCardTextColor, getSectionColors } from '@/components/contentblocks/colorUtils';
import EmbedContext from '@/context/embed';
import { usePlan } from '@/context/plan';

import type { ActionHighlightListAction } from './ActionHighlightsList';

const getCardTextColor = (theme: Theme) =>
  getSectionCardTextColor(theme, 'actionHighlights', theme.neutralDark);

const StyledCard = styled(Card)`
  position: relative;
  width: 100%;
  transition: all 0.5s ease;
  overflow: hidden;
  border-width: ${(props) => props.theme.cardBorderWidth};
  border-radius: ${(props) => props.theme.cardBorderRadius};
  background-color: ${({ theme }) =>
    getSectionColors(theme, 'actionHighlights').cardBackground || theme.themeColors.white};
  box-shadow: ${({ theme }) => cardRestingShadow(theme)};

  &:hover {
    transform: translateY(-5px);
    box-shadow: ${({ theme }) => cardHoverShadow(theme)};
  }

  @media print {
    background-color: #fff;
  }
`;

const StyledActionStatus = styled(ActionStatus)`
  border-bottom: 1px solid ${(props) => props.theme.themeColors.light};
`;

const StyledActionCardLink = styled(ActionLink)`
  text-decoration: none;
  color: ${({ theme }) => getCardTextColor(theme)};
  width: 100%;

  &:hover {
    text-decoration: none;
    color: ${({ theme }) => getCardTextColor(theme)};

    .card-title {
      text-decoration: underline;
    }
  }

  @media print {
    color: ${(props) => props.theme.neutralDark};
  }
`;

const ReadyBadge = styled(Badge)`
  position: absolute;
  top: 1em;
  left: 1em;
  background-color: ${(props) => props.theme.graphColors.green070};
`;

const StyledCardTitle = styled(CardTitle)`
  font-size: ${(props) => props.theme.fontSizeMd};
  color: ${({ theme }) => getCardTextColor(theme)};
  text-align: left;
  ${titleHyphenation}
  margin-bottom: 0;

  /* Card prints on white */
  @media print {
    color: ${(props) => props.theme.neutralDark};
  }
`;

const ImgArea = styled.div<{ $bgcolor?: string }>`
  min-height: 9rem;
  position: relative;
  background-color: ${(props) => props.$bgcolor || props.theme.themeColors.light};
`;

const CardImage = styled.img<{ $imageAlign: string }>`
  display: block;
  width: 100%;
  height: 9rem;
  object-fit: cover;
  object-position: ${(props) => props.$imageAlign};

  ${(props) => props.theme.breakpoints.up('md')} {
    height: 8rem;
  }
`;

const ActionNumber = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  margin: 0;
  z-index: 2;
  padding: ${(props) => props.theme.spaces.s050} ${(props) => props.theme.spaces.s100};
  font-size: ${(props) => props.theme.fontSizeBase};
  font-weight: ${(props) => props.theme.fontWeightBold};
  line-height: ${(props) => props.theme.lineHeightSm};
  color: ${(props) => props.theme.themeColors.black};
  background: ${(props) => props.theme.themeColors.white};
  border-radius: ${(props) => props.theme.cardBorderRadius} 0
    ${(props) => props.theme.cardBorderRadius} 0;

  &:after {
    content: '${({ theme }) => actionIdentifierDot(theme)}';
  }
`;

type ActionHighlightCardProps = {
  action: ActionHighlightListAction;
  image?: CardImageFragment | null;
  /* The <img> sizes attribute describing the card's rendered width */
  imageSizes: string;
  hideIdentifier?: boolean;
};

// TODO: FIX typechecking

export default function ActionHighlightCard(props: ActionHighlightCardProps) {
  const { action, image, imageSizes, hideIdentifier } = props;
  const plan = usePlan();
  const embed = useContext(EmbedContext);
  const theme = useTheme();
  const actionStatus = cleanActionStatus(action, plan.actionStatuses);
  let statusText = actionStatus.name || null;
  const statusColor = getStatusColorForAction(action, theme);
  // Either rendition may be missing independently; prefer large and fall back to small.
  const imageSrc = (image?.large ?? image?.small)?.src;

  // if Action is set in one of the phases, create message accordingly
  const { implementationPhase } = action;
  if (implementationPhase) {
    statusText = implementationPhase.name;
    if (actionStatus.name) statusText = `${statusText} (${actionStatus.name})`;
    // Let's assume if status is completed the phase is irrelevant
    if (actionStatus.identifier === 'completed') statusText = actionStatus.name;
  }

  let actionName = action.name;
  if (actionName.length > 120) actionName = `${action.name.substring(0, 120)}…`;
  return (
    <StyledActionCardLink action={action} target={embed.active ? '_blank' : undefined}>
      <StyledCard>
        {!hideIdentifier && <ActionNumber>{action.identifier}</ActionNumber>}
        <ImgArea $bgcolor={statusColor}>
          {image && imageSrc && (
            <CardImage
              src={imageSrc}
              srcSet={getImageSrcSet([image.small, image.large])}
              sizes={imageSizes}
              alt={image.altText}
              $imageAlign={getBgImageAlignment(image)}
            />
          )}
        </ImgArea>
        {statusText && (
          <StyledActionStatus
            statusSummary={action.statusSummary}
            completion={action.completion}
            text={statusText}
            plan={plan}
          />
        )}
        <CardBody>
          {actionStatus && actionStatus.identifier === 'completed' && (
            <ReadyBadge $pill>
              <Icon.Check color="#ffffff" width="2em" height="2em" />
            </ReadyBadge>
          )}
          <StyledCardTitle as="h3" className="card-title">
            {actionName}
          </StyledCardTitle>
        </CardBody>
      </StyledCard>
    </StyledActionCardLink>
  );
}
