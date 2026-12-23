import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';

import type { StreamFieldFragment } from '@/common/__generated__/graphql';
import { CARD_GRID_IMAGE_SIZES, getBgImageAlignment, getImageSrcSet } from '@/common/images';
import Card from '@/components/common/Card';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import { getReadableThemeTextColor, getSectionColors } from './colorUtils';

// Older themes lack the cardList settings
const getBackgroundColor = (theme: Theme) =>
  getSectionColors(theme, 'cardList').background || theme.brandDark;

const getCardBackgroundColor = (theme: Theme) =>
  getSectionColors(theme, 'cardList').cardBackground || theme.brandDark;

const getReadableColor = (theme: Theme, backgroundColor: string) =>
  getReadableThemeTextColor(backgroundColor, theme.themeColors.black, theme.themeColors.white);

const getColor = (theme: Theme) =>
  getSectionColors(theme, 'cardList').color || getReadableColor(theme, getBackgroundColor(theme));

const getCardColor = (theme: Theme) => getReadableColor(theme, getCardBackgroundColor(theme));

const CardListSection = styled.div`
  background-color: ${({ theme }) => getBackgroundColor(theme)};
  padding: var(--block-padding-top) 0 var(--block-padding-bottom) 0;

  a.card-wrapper {
    display: flex;
    width: 100%;
    color: ${(props) => props.theme.themeColors.black};

    &:hover {
      text-decoration: none;
      color: ${(props) => props.theme.themeColors.black};

      .card-title {
        text-decoration: underline;
      }
    }
  }

  ul {
    padding: 0;
    margin-bottom: 0;
  }
`;

const SectionHeader = styled.h2`
  text-align: center;
  color: ${({ theme }) => getColor(theme)} !important;
  margin-bottom: var(--block-header-margin-bottom);
`;

const Content = styled.p`
  max-width: 720px;
  margin: 0 auto;
  text-align: center;
  color: ${({ theme }) => getColor(theme)};
  font-size: ${(props) => props.theme.fontSizeBase};
  line-height: ${(props) => props.theme.lineHeightMd};
  margin-bottom: ${(props) => props.theme.spaces.s300};

  ${(props) => props.theme.breakpoints.up('md')} {
    font-size: ${(props) => props.theme.fontSizeMd};
    line-height: ${(props) => props.theme.lineHeightBase};
  }
`;

const CardHeader = styled.h3`
  color: ${({ theme }) => getCardColor(theme)};
  font-size: ${(props) => props.theme.fontSizeMd};
  line-height: ${(props) => props.theme.lineHeightSm};
`;

type CardListBlockData = Extract<StreamFieldFragment, { __typename: 'CardListBlock' }>;
type CardListBlockProps = Pick<CardListBlockData, 'cards' | 'heading' | 'lead'> & { id?: string };

const CardListBlock = (props: CardListBlockProps) => {
  const { id = '', heading, lead, cards } = props;
  const theme = useTheme();
  // TODO : Summon a key value for cards
  return (
    <CardListSection id={id}>
      <Container>
        {heading && <SectionHeader>{heading}</SectionHeader>}
        {lead && <Content>{lead}</Content>}
        <Row tag="ul" className="justify-content-center gy-4">
          {cards?.map((card, inx) => (
            <Col tag="li" xs="12" sm="6" lg="4" className="d-flex align-items-stretch" key={inx}>
              <a href={card.link ?? undefined} className="card-wrapper">
                <Card
                  imageUrl={(card.image?.large ?? card.image?.small)?.src}
                  imageSrcSet={getImageSrcSet([card.image?.small, card.image?.large])}
                  imageSizes={CARD_GRID_IMAGE_SIZES}
                  imageAlign={getBgImageAlignment(card.image ?? null)}
                  altText={card.image?.altText}
                  customBackgroundColor={getCardBackgroundColor(theme)}
                  customColor={getCardColor(theme)}
                  outline
                >
                  <div>
                    <CardHeader className="card-title">{card.heading}</CardHeader>
                    <p>{card.content}</p>
                  </div>
                </Card>
              </a>
            </Col>
          ))}
        </Row>
      </Container>
    </CardListSection>
  );
};

export default CardListBlock;
