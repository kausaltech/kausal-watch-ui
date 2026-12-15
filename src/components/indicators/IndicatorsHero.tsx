import type React from 'react';

import { usePathname } from 'next/navigation';

import styled from '@emotion/styled';

import { readableColor } from 'polished';

import { useTermTranslations } from '@/common/hooks/use-term-translations';
import { PlanTermConcept } from '@/common/terms';
import { Nav, NavItem } from '@/components/common/NavParts';
import RichText from '@/components/common/RichText';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';

import { NavigationLink } from '../../common/links';

const IndicatorsJumbo = styled.div`
  background-color: ${(props) => props.theme.neutralLight};
  padding: 3em 0;
  color: ${(props) =>
    readableColor(
      props.theme.neutralLight,
      props.theme.themeColors.black,
      props.theme.themeColors.white
    )};
  a {
    color: ${(props) =>
      readableColor(
        props.theme.neutralLight,
        props.theme.themeColors.black,
        props.theme.themeColors.white
      )};
  }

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
`;

const IndicatorsTabs = styled.div`
  background-color: ${(props) => props.theme.neutralLight};
  margin-bottom: ${(props) => props.theme.spaces.s200};
`;

const Tab = styled.div`
  background: ${(props) => props.theme.brandDark};
  color: ${(props) =>
    readableColor(
      props.theme.brandDark,
      props.theme.themeColors.black,
      props.theme.themeColors.white
    )};
  &:hover {
    color: ${(props) =>
      readableColor(
        props.theme.brandDark,
        props.theme.themeColors.dark,
        props.theme.themeColors.light
      )};
  }
  &.active {
    color: ${(props) => props.theme.linkColor};
    background: ${(props) => props.theme.themeColors.white};
    &:hover {
      color: ${(props) => props.theme.themeColors.black};
    }
  }
`;

interface Props {
  title?: string;
  leadContent?: string;
  showInsights?: boolean;
  children?: React.ReactNode;
  testId?: string;
}

function IndicatorsHero({ title, leadContent = '', showInsights = true, children, testId }: Props) {
  const pathname = usePathname();
  const tIndicator = useTermTranslations(PlanTermConcept.Indicator);

  const header = title ? title : tIndicator('indicators');

  return (
    <div data-testid={testId}>
      <IndicatorsJumbo>
        <Container>
          <h1>{header}</h1>
          {leadContent && (
            <Row>
              <Col sm="12" md="8" className="mb-3">
                <RichText html={leadContent} />
              </Col>
            </Row>
          )}
          {!!children && (
            <Row>
              <Col sm="12">{children}</Col>
            </Row>
          )}
        </Container>
      </IndicatorsJumbo>
      {showInsights && (
        <IndicatorsTabs>
          <Container>
            <Nav>
              <NavItem>
                <NavigationLink slug="/indicators">
                  <Tab className={`nav-link ${pathname?.includes('/indicators') ? 'active' : ''}`}>
                    {tIndicator('indicators-as-list')}
                  </Tab>
                </NavigationLink>
              </NavItem>
              <NavItem>
                <NavigationLink slug="/insight">
                  <Tab className={`nav-link ${pathname?.includes('/insight') ? 'active' : ''}`}>
                    {tIndicator('indicators-as-insight')}
                  </Tab>
                </NavigationLink>
              </NavItem>
            </Nav>
          </Container>
        </IndicatorsTabs>
      )}
    </div>
  );
}

export default IndicatorsHero;
