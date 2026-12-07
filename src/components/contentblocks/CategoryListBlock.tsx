import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import type { Theme } from '@kausal/themes/types';
import { readableColor } from 'polished';

import type { CardImageFragment } from '@/common/__generated__/graphql';
import type { CommonContentBlockProps } from '@/common/blocks.types';
import { CARD_GRID_IMAGE_SIZES, getBgImageAlignment, getImageSrcSet } from '@/common/images';
import { Link } from '@/common/links';
import Card from '@/components/common/Card';
import RichText from '@/components/common/RichText';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import { SectionHeader } from '@/components/contentblocks/ActionListBlock';
import { useFallbackCategories } from '@/context/categories';
import { CATEGORY_FRAGMENT } from '@/fragments/category.fragment';

import { getReadableThemeTextColor, getSectionCardTextColor, getSectionColors } from './colorUtils';

const getColor = (theme: Theme, darkFallback = theme.themeColors.black) =>
  theme.section.categoryList?.color ||
  readableColor(theme.neutralLight, darkFallback, theme.themeColors.white);

const getBackgroundColor = (theme: Theme) =>
  theme.section.categoryList?.background || theme.neutralLight;

const getCardTextColor = (theme: Theme, darkColor: string) =>
  getSectionCardTextColor(theme, 'categoryList', darkColor);

const CategoryListSection = styled.div`
  background-color: ${({ theme }) => getBackgroundColor(theme)};
  padding: var(--block-padding-top) 0 var(--block-padding-bottom) 0;
  color: ${({ theme }) => getColor(theme)};

  ${(props) => props.theme.breakpoints.up('md')} {
    h2 {
      font-size: ${(props) => props.theme.fontSizeXl};
    }
  }

  a.card-wrapper {
    display: flex;
    width: 100%;
    color: ${({ theme }) => theme.themeColors.black};

    &:hover {
      color: ${({ theme }) => theme.themeColors.black};
      text-decoration: none;

      .card-title {
        text-decoration: underline;
      }
    }

    /* Card prints on white */
    @media print {
      .card {
        background-color: #fff;
        color: ${({ theme }) => theme.themeColors.black};
      }
    }
  }

  ul {
    padding: 0;
    margin-bottom: 0;
  }

  .lead-text {
    max-width: 720px;
    margin: 0 auto;
    text-align: center;
    font-size: ${(props) => props.theme.fontSizeBase};
    line-height: ${(props) => props.theme.lineHeightMd};
    margin-bottom: ${(props) => props.theme.spaces.s300};
  }

  ${(props) => props.theme.breakpoints.up('md')} {
    .lead-text {
      font-size: ${(props) => props.theme.fontSizeMd};
      line-height: ${(props) => props.theme.lineHeightBase};
    }
  }
`;

const CategoryListHeader = styled(SectionHeader)`
  color: ${({ theme }) =>
    getReadableThemeTextColor(
      getBackgroundColor(theme),
      theme.headingsColor,
      theme.themeColors.white
    )};
`;

const CardHeader = styled.h3`
  color: ${({ theme }) => getCardTextColor(theme, theme.textColor.primary)};
  font-size: ${(props) => props.theme.fontSizeMd};
  line-height: ${(props) => props.theme.lineHeightMd};

  @media print {
    color: ${(props) => props.theme.textColor.primary};
  }
`;

const Identifier = styled.span`
  color: ${({ theme }) => getCardTextColor(theme, theme.textColor.tertiary)};

  @media print {
    color: ${(props) => props.theme.textColor.tertiary};
  }
`;

export type CategoryListBlockCategory = {
  id: string;
  image?: CardImageFragment | null;
  color?: string | null;
  iconSvgUrl?: string | null;
  iconImage?: {
    rendition: {
      src: string;
    } | null;
  } | null;
  identifier: string;
  name: string;
  shortDescription?: string;
  leadParagraph?: string;
  categoryPage?: {
    urlPath: string;
    live: boolean;
  } | null;
  type: {
    hideCategoryIdentifiers: boolean;
  };
};

interface CategoryListBlockProps extends CommonContentBlockProps {
  categories?: Array<CategoryListBlockCategory> | null;
  fallbackImage?: CardImageFragment | null;
  heading?: string;
  lead?: string | null;
  style?: 'treemap' | 'cards';
}

export default function CategoryListBlock(props: CategoryListBlockProps) {
  const theme = useTheme();
  const { cardBackground } = getSectionColors(theme, 'categoryList');
  const cardColor = getCardTextColor(theme, theme.themeColors.black);
  const fallbackCategories = useFallbackCategories();
  const { id = '', fallbackImage, heading, lead, categories: providedCategories } = props;
  const categories: CategoryListBlockCategory[] = providedCategories ?? fallbackCategories;

  /*
    Determine what image to use on category card
    If category has no own image but has icon use icon on colored bg
    If category has no own color use bradDark color as background
    If category has no own image and no icon use fallback image
    If category has own image use that
  */
  type CardImageType = (category: CategoryListBlockCategory) => {
    type: 'image' | 'icon';
    src: string | undefined;
    srcSet?: string;
    alignment: string;
  };

  // An image object can exist while both of its renditions failed to generate.
  // Treat such an image as missing so the icon or fallback image is used instead.
  const hasRendition = (image: CardImageFragment | null | undefined) =>
    image?.small != null || image?.large != null;

  const getCardImage: CardImageType = (category) => {
    const categoryImage = hasRendition(category.image) ? category.image : null;
    if (!categoryImage && category.iconImage) {
      return {
        type: 'icon',
        src: category.iconImage?.rendition?.src,
        alignment: 'center',
      };
    }
    const image = categoryImage ?? fallbackImage;
    return {
      type: 'image',
      src: (image?.large ?? image?.small)?.src,
      srcSet: getImageSrcSet([image?.small, image?.large]),
      alignment: getBgImageAlignment(image ?? null),
    };
  };

  return (
    <CategoryListSection id={id}>
      <Container>
        {heading ? <CategoryListHeader>{heading}</CategoryListHeader> : null}
        {lead ? <RichText html={lead} className="lead-text" /> : null}
        <Row tag="ul" className="justify-content-center gy-4">
          {categories
            ?.filter((cat) => cat?.categoryPage?.live)
            .map(
              (cat) =>
                cat.categoryPage && (
                  <Col
                    tag="li"
                    xs="12"
                    sm="6"
                    lg="4"
                    key={cat.id}
                    className="d-flex align-items-stretch"
                  >
                    <Link href={cat.categoryPage.urlPath} className="card-wrapper">
                      <Card
                        imageUrl={getCardImage(cat).src}
                        imageSrcSet={getCardImage(cat).srcSet}
                        imageSizes={CARD_GRID_IMAGE_SIZES}
                        imageAlign={getCardImage(cat).alignment}
                        imageType={getCardImage(cat).type}
                        colorEffect={cat.color ?? undefined}
                        customBackgroundColor={cardBackground}
                        customColor={cardColor}
                        altText={cat.image?.altText}
                      >
                        <div>
                          <CardHeader className="card-title">
                            {!cat?.type.hideCategoryIdentifiers && (
                              <Identifier>{cat.identifier}. </Identifier>
                            )}
                            {cat.name}
                          </CardHeader>
                          {cat.leadParagraph && <p>{cat.leadParagraph}</p>}
                        </div>
                      </Card>
                    </Link>
                  </Col>
                )
            )}
        </Row>
      </Container>
    </CategoryListSection>
  );
}

CategoryListBlock.fragments = {
  category: CATEGORY_FRAGMENT,
};
