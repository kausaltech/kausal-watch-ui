import { type ChangeEvent, type SyntheticEvent, useEffect, useState } from 'react';

import Alert from '@mui/material/Alert';

import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { readableColor } from 'polished';

import ContentLoader from '@common/components/ContentLoader';

import type { SearchQuery } from '@/common/__generated__/graphql';
import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { Link } from '@/common/links';
import { SEARCH_QUERY } from '@/common/search';
import { PlanTermConcept } from '@/common/terms';
import Button from '@/components/common/Button';
import { FormGroup, Input, Label } from '@/components/common/FormControls';
import TextInput from '@/components/common/TextInput';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import PlanChip from '@/components/plans/PlanChip';
import { usePlan } from '@/context/plan';

import { trackSearch } from '../MatomoAnalytics';

const SearchSection = styled.div`
  padding-bottom: ${(props) => props.theme.spaces.s050};
  background-color: ${(props) => props.theme.neutralLight};
  color: ${(props) =>
    readableColor(
      props.theme.neutralLight,
      props.theme.themeColors.black,
      props.theme.themeColors.white
    )};

  @media print {
    display: none;
  }
`;

const SearchHeader = styled.div`
  padding-top: ${(props) => props.theme.spaces.s300};
  margin-bottom: ${(props) => props.theme.spaces.s100};
  background-color: ${(props) => props.theme.neutralLight};

  h1 {
    font-size: ${(props) => props.theme.fontSizeXl};
    margin-bottom: ${(props) => props.theme.spaces.s150};
    color: ${(props) =>
      readableColor(
        props.theme.neutralLight,
        props.theme.headingsColor,
        props.theme.themeColors.white
      )};

    ${(props) => props.theme.breakpoints.up('md')} {
      font-size: ${(props) => props.theme.fontSizeXxl};
    }
  }

  h2 {
    font-size: ${(props) => props.theme.fontSizeLg};
    margin-bottom: ${(props) => props.theme.spaces.s200};
  }
`;

const ResultsHeader = styled.h2`
  margin: ${(props) => props.theme.spaces.s300} 0 ${(props) => props.theme.spaces.s300} 0;
  font-size: ${(props) => props.theme.fontSizeBase};
`;

const HitType = styled.div`
  margin-bottom: ${(props) => props.theme.spaces.s050};
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  text-transform: uppercase;
  letter-spacing: 0.25px;
`;

const SearchResultMeta = styled.div`
  display: flex;
  /* The type goes under the plan chip when they don't fit side by side */
  flex-wrap: wrap;
  column-gap: ${(props) => props.theme.spaces.s100};
  justify-content: space-between;
  margin-bottom: ${(props) => props.theme.spaces.s150};
`;

const SearchResultList = styled.ul`
  list-style: none;
  margin: 0 0 ${(props) => props.theme.spaces.s600} 0;
  padding: 0;
`;

const StyledSearchResultItem = styled.li`
  margin: 0;
  padding: ${(props) => props.theme.spaces.s100} 0 ${(props) => props.theme.spaces.s150} 0;
  border-top: 1px solid ${(props) => props.theme.themeColors.dark};

  h3 {
    margin: 0 0 ${(props) => props.theme.spaces.s050};
    font-size: ${(props) => props.theme.fontSizeBase};
    font-family: ${(props) => `${props.theme.fontFamily}, ${props.theme.fontFamilyFallback}`};
    text-decoration: underline;

    &:hover {
      text-decoration: none !important;
    }
  }

  a:hover {
    color: inherit !important;
    text-decoration: none !important;
  }
`;

const ResultExcerpt = styled.div`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`} em {
    font-style: normal;
    font-weight: ${(props) => props.theme.fontWeightBold};
  }
`;

type SearchResultItemProps = {
  hit: NonNullable<NonNullable<SearchQuery['search']>['hits']>[number];
};

function SearchResultItem({ hit }: SearchResultItemProps) {
  const t = useTranslations();
  const tAction = useTermTranslations();
  const tIndicator = useTermTranslations(PlanTermConcept.Indicator);
  const { object, page } = hit;
  const primaryOrg = object && 'primaryOrg' in object ? object.primaryOrg : undefined;
  let hitTypeName;

  if (object) {
    const typename = object.__typename;
    if (typename === 'Action') {
      hitTypeName = tAction('action');
    } else if (typename === 'Indicator') {
      hitTypeName = tIndicator('indicator');
    }
  } else if (page) {
    if ('category' in page && page.category) {
      hitTypeName = page.category.level?.name;
    }
    if (!hitTypeName) hitTypeName = t('page');
  }
  const showPlanChip = true;
  const hitImage = primaryOrg?.logo?.rendition?.src ?? hit.plan.image?.rendition?.src ?? undefined;
  const hitOrganization = primaryOrg?.name ?? hit.plan.organization.name;

  return (
    <StyledSearchResultItem>
      <SearchResultMeta>
        {showPlanChip && (
          <PlanChip
            planImage={hitImage}
            planShortName={hit.plan.shortName || hit.plan.name}
            organization={hitOrganization}
            size="md"
          />
        )}
        {hitTypeName && <HitType>{hitTypeName}</HitType>}
      </SearchResultMeta>
      {hit.url ? (
        <Link href={hit.url}>
          <h3>{hit.title}</h3>
        </Link>
      ) : (
        <h3>{hit.title}</h3>
      )}
      <ResultExcerpt>
        <span dangerouslySetInnerHTML={{ __html: hit.highlight ?? '' }} />
        ...
      </ResultExcerpt>
      {/* TODO: Add ellipsis or indication for truncated text */}
    </StyledSearchResultItem>
  );
}

type SearchResultsProps = {
  search: {
    q: string;
    onlyOtherPlans: boolean;
  };
};

function SearchResults({ search }: SearchResultsProps) {
  const plan = usePlan();
  const t = useTranslations();
  const theme = useTheme();
  const enableSearchAcrossPlans = theme.settings.search?.enableSearchAcrossPlans !== false;
  const onlyOtherPlans = enableSearchAcrossPlans && search.onlyOtherPlans;
  const { error, loading, data } = useQuery(SEARCH_QUERY, {
    variables: {
      plan: plan.identifier,
      query: search.q,
      onlyOtherPlans,
      clientUrl: plan.viewUrl,
    },
  });

  useEffect(() => {
    if (search.q && data?.search?.hits) {
      trackSearch(search.q, onlyOtherPlans, data.search.hits.length);
    }
  }, [search, onlyOtherPlans, data]);

  if (error) {
    return (
      <ResultsHeader>
        <Alert severity="warning">
          <h2>{t('error-with-code')}</h2>
          {error.message}
        </Alert>
      </ResultsHeader>
    );
  }
  if (loading) {
    return (
      <ResultsHeader>
        <ContentLoader message={t('loading')} />
      </ResultsHeader>
    );
  }
  const hits = data?.search?.hits ?? [];

  return (
    <Row>
      <Col sm="12" md={{ offset: 2, size: 8 }}>
        <div role="alert">
          <ResultsHeader>
            {`${t('number-of-search-results', { count: hits.length })} `}
            &apos;
            {search.q}
            &apos;
          </ResultsHeader>
        </div>
        <SearchResultList>
          {hits.map((hit) => (
            <SearchResultItem key={hit.url} hit={hit} />
          ))}
        </SearchResultList>
      </Col>
    </Row>
  );
}

export type SearchState = {
  q: string;
  onlyOtherPlans: boolean;
  [key: string]: boolean | string;
};

type SearchViewProps = {
  search: SearchState;
  onSearchChange: (search: SearchState) => void;
  testId?: string;
};

function SearchViewContent(props: SearchViewProps) {
  const { search, onSearchChange, testId } = props;
  const [userSearch, setUserSearch] = useState<SearchResultsProps['search']>(search);
  const t = useTranslations();
  const theme = useTheme();
  const enableSearchAcrossPlans = theme.settings.search?.enableSearchAcrossPlans !== false;

  const handleValueChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { target } = event;
    const { name } = target;
    let value: boolean | string;
    if (target.type === 'checkbox') {
      value = target.checked;
    } else {
      value = target.value;
    }
    // We use form- as a prefix to avoid name collisions with other components
    setUserSearch({
      ...userSearch,
      [name.replace('form-', '')]: value,
    });
  };
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchChange(userSearch);
  };

  return (
    <>
      <SearchSection id="search-results" data-testid={testId}>
        <SearchHeader>
          <Container>
            <Row>
              <Col sm="12" md={{ offset: 3, size: 6 }}>
                <h1>{t('search')}</h1>
                <form onSubmit={handleSubmit}>
                  <TextInput
                    type="search"
                    id="form-q"
                    name="q"
                    placeholder={t('search-from-plans')}
                    value={userSearch?.q}
                    onChange={handleValueChange}
                    aria-label={t('search')}
                    helpText={t('search-help-text')}
                    data-testid="search-form"
                  />
                  {enableSearchAcrossPlans && (
                    <FormGroup switch>
                      <Input
                        type="switch"
                        id="other-plans-only"
                        name="onlyOtherPlans"
                        checked={userSearch?.onlyOtherPlans ?? false}
                        onChange={handleValueChange}
                      />
                      <Label for="other-plans-only">{t('other-plans-only')}</Label>
                    </FormGroup>
                  )}
                  <Button type="submit" color="primary" className="mb-3" fullWidth>
                    {t('search')}
                  </Button>
                </form>
              </Col>
            </Row>
          </Container>
        </SearchHeader>
      </SearchSection>
      <Container>
        {search.q ? (
          <SearchResults search={search} />
        ) : (
          <Col sm="12" md={{ offset: 2, size: 8 }} className="mt-5">
            <Alert severity="info">
              <ResultsHeader>{t('search-no-results')}</ResultsHeader>
            </Alert>
          </Col>
        )}
      </Container>
    </>
  );
}
export function getSearchFromQuery(query: Record<string, string>): SearchState {
  const { q, onlyOtherPlans, ...rest } = query;
  return {
    q: q ?? '',
    onlyOtherPlans: onlyOtherPlans === 'true',
    ...rest,
  };
}

function SearchView(props: SearchViewProps) {
  return (
    <SearchViewContent
      key={`${props.search.q}:${String(props.search.onlyOtherPlans)}`}
      {...props}
    />
  );
}

export default SearchView;
