import styled from '@emotion/styled';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import ContentLoader from '@common/components/ContentLoader';

import type {
  IndicatorHightlightListQuery,
  IndicatorHightlightListQueryVariables,
} from '@/common/__generated__/graphql';
import { SiteGeneralContentIndicatorTerm } from '@/common/__generated__/graphql';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { IndicatorListLink } from '@/common/links';
import { PlanTermConcept } from '@/common/terms';
import Button from '@/components/common/Button';
import Icon from '@/components/common/Icon';
import { Col, Row } from '@/components/common/layout/LayoutGrid';
import { getReadableThemeTextColor, getSectionColors } from '@/components/contentblocks/colorUtils';
import { usePlan } from '@/context/plan';

import IndicatorHighlightCard from './IndicatorHighlightCard';

export const GET_INDICATOR_HIGHLIGHTS: TypedDocumentNode<
  IndicatorHightlightListQuery,
  IndicatorHightlightListQueryVariables
> = gql`
  query IndicatorHightlightList($plan: ID!, $first: Int!, $orderBy: String!) {
    planIndicators(plan: $plan, first: $first, orderBy: $orderBy, hasData: true, hasGoals: true) {
      id
      identifier
      name
      unit {
        id
        name
        shortName
      }
      latestValue {
        id
        value
      }
      updatedAt
      level(plan: $plan)
    }
  }
`;

const ListHeader = styled(Col)`
  h2 {
    text-align: center;
    padding: ${(props) => props.theme.spaces.s100};
    color: ${({ theme }) =>
      getReadableThemeTextColor(
        getSectionColors(theme, 'indicatorHighlights').background || theme.themeColors.white,
        theme.headingsColor,
        theme.themeColors.white
      )};
    margin-bottom: ${(props) => props.theme.spaces.s300};
    font-size: ${(props) => props.theme.fontSizeLg};

    ${(props) => props.theme.breakpoints.up('md')} {
      font-size: ${(props) => props.theme.fontSizeXl};
    }
  }
`;

const CardContainer = styled(Col)`
  margin-bottom: ${(props) => props.theme.spaces.s150};

  .card {
    height: 100%;
  }
`;

export type IndicatorHighlightListIndicator = NonNullable<
  IndicatorHightlightListQuery['planIndicators']
>;

type IndicatorCardListProps = {
  indicators: IndicatorHighlightListIndicator | null | undefined;
};

function IndicatorCardList(props: IndicatorCardListProps) {
  const t = useTranslations();
  const plan = usePlan();
  const buttonLabel =
    plan.generalContent.indicatorTerm === SiteGeneralContentIndicatorTerm.Measure
      ? t('see-all-measures')
      : t('see-all-indicators');

  const { indicators } = props;

  return (
    <Row>
      <ListHeader xs="12">
        <h2>{t('recently-updated-indicators')}</h2>
      </ListHeader>
      {indicators?.map(
        (item) =>
          item && (
            <CardContainer
              xs="12"
              md="6"
              lg="4"
              key={item?.id}
              className="mb-4 d-flex"
              style={{ transition: 'all 0.5s ease' }}
            >
              <IndicatorHighlightCard
                objectid={item?.id}
                level={item?.level}
                name={item?.name}
                value={item?.latestValue?.value}
                unit={item?.unit.shortName || item?.unit.name}
              />
            </CardContainer>
          )
      )}
      <Col xs="12" className="mt-5 mb-3">
        <IndicatorListLink>
          <Button color="primary">
            {buttonLabel} <Icon.ArrowRight />
          </Button>
        </IndicatorListLink>
      </Col>
    </Row>
  );
}

type IndicatorHighlightsListProps = {
  planIdentifier: string;
};

function IndicatorHighlightsList(props: IndicatorHighlightsListProps) {
  const t = useTranslations();
  const tIndicator = useTermTranslations(PlanTermConcept.Indicator);
  const { planIdentifier } = props;
  const queryParams = {
    plan: planIdentifier,
    first: 6,
    orderBy: '-updatedAt',
  };

  const { loading, error, data } = useQuery(GET_INDICATOR_HIGHLIGHTS, {
    variables: queryParams,
  });

  if (loading) return <ContentLoader message={t('loading')} />;
  if (error) return <p>{tIndicator('error-loading-indicators')}</p>;
  return <IndicatorCardList indicators={data?.planIndicators} />;
}

export default IndicatorHighlightsList;
