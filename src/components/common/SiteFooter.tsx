import CircularProgress from '@mui/material/CircularProgress';
import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { signIn, useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { transparentize } from 'polished';
import { BoxArrowRight } from 'react-bootstrap-icons';
import SVG from 'react-inlinesvg';

import { titleHyphenation } from '@common/themes/styles/hyphenation';
import { getThemeStaticURL } from '@common/themes/theme';

import { Link, NavigationLink } from '@/common/links';
import { Container } from '@/components/common/layout/LayoutGrid';
import PlanSelector from '@/components/plans/PlanSelector';
import { usePlan } from '@/context/plan';
import { useHandleSignOut } from '@/utils/auth.utils';
import Button from './Button';
import Icon, { type ValidIconName } from './Icon';

const StyledButton = styled(Button)`
  font-size: inherit;
  padding: 0;
  background: transparent;
  color: ${({ theme }) => theme.footerColor};
  text-decoration: none;
  line-height: unset;

  &:hover {
    background: transparent;
    color: ${({ theme }) => theme.footerColor};
    text-decoration: underline;
  }
`;

const StyledFooter = styled.footer`
  position: relative;
  min-height: 14em;
  clear: both;
  background-color: ${(props) => props.theme.footerBackgroundColor};
  color: ${(props) => props.theme.footerColor};
  padding: ${(props) => props.theme.spaces.s400} 0;

  a {
    color: ${(props) => props.theme.footerColor};
    /* Long words and URLs would otherwise widen a narrow page */
    ${titleHyphenation}
    overflow-wrap: anywhere;

    &:hover {
      color: ${(props) => props.theme.footerColor};
      text-decoration: underline;
    }
  }

  /* At least the 24px target size */
  li > a {
    display: inline-block;
    min-height: 24px;
  }

  .footer-column {
    ${(props) => props.theme.breakpoints.down('md')} {
      margin-bottom: ${(props) => props.theme.spaces.s300};
      text-align: center;
    }
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    text-align: center;
  }

  @media print {
    display: none;
  }
`;

const Branding = styled.div`
  display: flex;
  flex-direction: ${(props) => {
    let direction: 'row' | 'column';
    switch (props.theme.footerLogoPlacement) {
      case 'left':
        direction = 'row';
        break;
      case 'top':
        direction = 'column';
        break;
      default:
        direction = 'row';
    }
    return direction;
  }};
  margin-bottom: ${(props) => props.theme.spaces.s300};

  ${(props) => props.theme.breakpoints.down('md')} {
    flex-direction: column;
    width: 100%;
  }
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-start;
  height: calc(${(props) => props.theme.footerLogoSize} * ${(props) => props.theme.spaces.s400});
  max-width: calc(
    ${(props) => props.theme.footerLogoSize} * 4 * ${(props) => props.theme.spaces.s300}
  );
  margin-right: ${(props) => props.theme.spaces.s200};
  margin: ${(props) => props.theme.spaces.s150} ${(props) => props.theme.spaces.s200}
    ${(props) => props.theme.spaces.s150} 0;

  .footer-org-logo {
    height: 100%;
    max-width: 100%;

    &.footer-logo-bitmap {
      height: auto;
      max-height: 100%;
    }
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    margin: 0 auto ${(props) => props.theme.spaces.s200};
  }
`;

const FooterLogoLink = styled.a`
  display: flex;
  align-items: center;
  height: 100%;
  max-width: 100%;

  .footer-org-logo {
    height: 100%;
    max-width: 100%;
  }
`;

const ServiceTitle = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  font-size: ${(props) => props.theme.fontSizeMd};
  font-weight: ${(props) => props.theme.fontWeightBold};

  /* At least the 24px target size */
  a {
    display: inline-block;
    min-height: 24px;
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    flex-direction: column;
  }
`;

const OrgTitle = styled.div`
  font-size: ${(props) => props.theme.fontSizeBase};
  font-weight: ${(props) => props.theme.fontWeightBold};
`;

const FooterNav = styled.nav`
  line-height: ${(props) => props.theme.lineHeightSm};
`;

const FooterNavItems = styled.ul`
  display: flex;
  justify-content: flex-start;
  gap: ${(props) => props.theme.spaces.s300};
  flex-wrap: wrap;
  list-style: none;
  padding: 0;
  margin-bottom: ${(props) => props.theme.spaces.s300};

  ${(props) => props.theme.breakpoints.down('md')} {
    gap: ${(props) => props.theme.spaces.s300} ${(props) => props.theme.spaces.s200};
    justify-content: center;
    width: 100%;
  }
`;

const FooterNavItem = styled.li`
  flex: 1 0 240px;
  font-size: ${(props) => props.theme.fontSizeBase};
  font-weight: ${(props) => props.theme.fontWeightBold};

  ${(props) => props.theme.breakpoints.up('md')} {
    flex: 1 0 auto;
    max-width: 240px;
  }
`;

const FooterNavHeading = styled.div`
  &:after {
    content: '';
  }
`;

const FooterSubnav = styled.ul`
  list-style: none;
  padding: 0;
`;

const FooterNavSubItem = styled.li`
  margin-top: ${(props) => props.theme.spaces.s100};
  font-size: ${(props) => props.theme.fontSizeSm};
  font-weight: ${(props) => props.theme.fontWeightNormal};
`;

const UtilitySection = styled.div`
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: ${(props) => props.theme.spaces.s200} 0 0;
  border-top: 1px solid ${(props) => transparentize(0.8, props.theme.footerColor)};
  line-height: ${(props) => props.theme.lineHeightSm};

  ${(props) => props.theme.breakpoints.down('md')} {
    flex-direction: column;
    align-items: center;
    width: 100%;
  }
`;

const UtilityColumn = styled.ul`
  display: flex;
  list-style: none;
  padding: 0;
  margin: 0;

  ${(props) => props.theme.breakpoints.down('md')} {
    flex-direction: column;
    align-items: center;
    width: 100%;

    &:first-child {
      margin-bottom: ${(props) => props.theme.spaces.s150};
    }
  }
`;

const UtilityItem = styled.li`
  margin-left: ${(props) => props.theme.spaces.s150};
  margin-bottom: ${(props) => props.theme.spaces.s200};
  font-weight: ${(props) => props.theme.fontWeightBold};

  &:first-child {
    margin-left: 0;
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    margin-left: 0;

    &:before {
      content: '';
      margin-left: 0;
    }
  }
`;

const TopButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-family: ${(props) => `${props.theme.fontFamily}, ${props.theme.fontFamilyFallback}`};
  font-weight: ${(props) => props.theme.fontWeightBold};
  cursor: pointer;
  color: ${(props) => props.theme.footerColor};

  .icon {
    margin-top: -0.25em;
  }

  &:hover {
    color: ${(props) => props.theme.footerColor};
    text-decoration: underline;
  }
`;

const BaseSection = styled.div`
  display: flex;
  justify-content: space-between;
  padding: ${(props) => props.theme.spaces.s200} 0;
  border-top: 1px solid ${(props) => transparentize(0.8, props.theme.footerColor)};
  line-height: ${(props) => props.theme.lineHeightSm};

  ${(props) => props.theme.breakpoints.down('lg')} {
    flex-direction: column;
    align-items: left;
  }
`;

const BaseColumn = styled.ul`
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  padding: 0;

  ${(props) => props.theme.breakpoints.down('lg')} {
    justify-content: left;
    flex-basis: 100%;
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    justify-content: center;
  }
`;

const BaseItem = styled.li`
  margin: 0 0 ${(props) => props.theme.spaces.s100} ${(props) => props.theme.spaces.s050};
  &:before {
    content: '•';
    margin-right: ${(props) => props.theme.spaces.s050};
  }
  &:first-child {
    margin-left: 0;

    &:before {
      content: '';
      margin-right: 0;
    }
  }
`;

const BaseLink = styled.li`
  margin-left: ${(props) => props.theme.spaces.s200};

  a {
    text-decoration: underline;

    &:hover {
      text-decoration: none;
    }
  }

  ${(props) => props.theme.breakpoints.down('lg')} {
    &:first-child {
      margin-left: 0;
    }
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    margin: 0 0 ${(props) => props.theme.spaces.s200};
    max-width: 100%;
    width: 50%;
    padding: 0 ${(props) => props.theme.spaces.s100};
  }
`;

const SecondFooter = styled.div`
  background-color: ${(props) => props.theme.secondFooterBackgroundColor};
  color: ${(props) => props.theme.secondFooterColor};
`;

const FooterExtras = styled.div`
  padding: ${(props) => props.theme.spaces.s100} 0;
`;

const FooterStatement = styled.div`
  max-width: 800px;
  margin-bottom: ${(props) => props.theme.spaces.s100};

  h1,
  h2,
  h3 {
    font-size: ${(props) => props.theme.fontSizeBase};
    color: ${(props) => props.theme.footerColor};
  }

  ${(props) => props.theme.breakpoints.up('md')} {
    margin-right: ${(props) => props.theme.spaces.s200};
  }
`;

const FundingInstruments = styled.div<{ $wrap?: boolean }>`
  width: 100%;
  flex: 1 0 auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: ${(props) => (props.$wrap ? 'center' : 'flex-end')};
  padding: 0;
  margin-bottom: ${(props) => props.theme.spaces.s200};
`;

const FundingHeader = styled.div`
  flex-basis: 100%;
  text-align: right;
  margin-bottom: ${(props) => props.theme.spaces.s100};
  ${(props) => props.theme.breakpoints.down('md')} {
    text-align: center;
  }
`;

const FundingInstrumentContainer = styled.div<{ $small?: boolean }>`
  height: ${(props) => (props.$small ? '10rem' : '12rem')};
  width: ${(props) => (props.$small ? '10rem' : '12rem')};
  margin-left: ${(props) => props.theme.spaces.s300};
  text-align: right;

  svg {
    height: 100%;
    max-width: 100%;
  }

  ${(props) => props.theme.breakpoints.down('md')} {
    margin: ${(props) => props.theme.spaces.s200};
    text-align: center;
  }
`;

export type UtilityLink = {
  id: string;
  name: string;
  slug: string;
  icon?: string;
};

export type FooterNavItem = {
  id: string;
  name: string;
  slug?: string;
  children?: FooterNavItem[];
};

export type FooterAdditionalLink = {
  id: string;
  name: string;
  slug?: string;
  url?: string;
  viewUrl?: string;
  crossPlanLink?: boolean;
};

type SiteFooterProps = {
  siteTitle?: string;
  ownerUrl: string;
  ownerName: string;
  creativeCommonsLicense: string;
  copyrightText: string;
  footerStatement?: string;
  ownerLinks?: { title: string; url: string }[];
  navItems: FooterNavItem[];
  utilityLinks: UtilityLink[];
  additionalLinks: FooterAdditionalLink[];
  fundingInstruments: {
    id: string;
    name: string;
    link?: string | null;
    logo: string;
  }[];
  otherLogos: {
    id: string;
    name: string;
    link?: string | null;
    logo: string;
  }[];
};

function SiteFooter(props: SiteFooterProps) {
  const t = useTranslations();
  const theme = useTheme();
  const plan = usePlan();
  const session = useSession();
  const handleSignOut = useHandleSignOut();
  const {
    siteTitle,
    ownerUrl,
    ownerName,
    creativeCommonsLicense,
    copyrightText,
    navItems,
    additionalLinks = [],
    utilityLinks = [],
    fundingInstruments = [],
    otherLogos,
    footerStatement,
    ownerLinks = [],
  } = props;

  const showUiLogin = plan.features.showLoginLinkInPublicUi;
  const isAuthLoading = session.status === 'loading';
  const isAuthenticated = session.status === 'authenticated';

  const orgLogo = (() => {
    if (theme.themeLogoWhiteUrl.endsWith('.png')) {
      return (
        // Theme assets are already deployment-owned static files; Next image optimization adds no value.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={getThemeStaticURL(theme.themeLogoWhiteUrl)}
          alt={`${ownerName}, ${siteTitle} ${t('front-page')}`}
          className="footer-org-logo footer-logo-bitmap"
          aria-hidden="true"
        />
      );
    } else {
      return (
        <SVG
          src={getThemeStaticURL(theme.themeLogoWhiteUrl)}
          title={`${ownerName}, ${siteTitle} ${t('front-page')}`}
          preserveAspectRatio="xMinYMid meet"
          className="footer-org-logo"
          aria-hidden="true"
        />
      );
    }
  })();

  function scrollToTop(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    window.scrollTo(0, 0);
  }

  const isLocalLink = (link: string) => link.endsWith('.localhost');

  function appendPort(link?: string) {
    if (typeof link !== 'string') {
      return link;
    }

    if (isLocalLink(link)) {
      return `${link}:3000`;
    }

    return link;
  }

  const absoluteLink = (link: string, slug: string) => `${appendPort(link)}${slug}`;

  return (
    <StyledFooter className="site-footer">
      <Container>
        <FooterNav aria-label={t('nav-footer')}>
          <Branding>
            {theme.themeLogoWhiteUrl !== '' && (
              <Logo>
                {theme?.footerLogoLink ? (
                  <FooterLogoLink
                    href={theme.footerLogoLink}
                    aria-label={`${ownerName}, ${siteTitle} ${t('front-page')}`}
                  >
                    {orgLogo}
                  </FooterLogoLink>
                ) : (
                  orgLogo
                )}
              </Logo>
            )}
            {!theme.settings.footerLogoOnly && (
              <ServiceTitle>
                <Link href="/">{siteTitle}</Link>
                <PlanSelector color={theme.footerColor} />
              </ServiceTitle>
            )}
          </Branding>
          <FooterNavItems>
            {navItems &&
              navItems.map((page) => (
                <FooterNavItem key={page.id}>
                  {!page.children?.length && page.slug && (
                    <NavigationLink slug={page.slug}>
                      <>
                        {theme?.navLinkIcons && (
                          <Icon.AngleRight
                            color={theme.footerColor}
                            aria-hidden="true"
                            className="me-1"
                          />
                        )}
                        {page.name}
                      </>
                    </NavigationLink>
                  )}
                  {page.children && page.children?.length > 0 && (
                    <>
                      <FooterNavHeading id={`footer-nav-heading-${page.id}`}>
                        {page.name}
                      </FooterNavHeading>
                      <FooterSubnav aria-labelledby={`footer-nav-heading-${page.id}`}>
                        {page.children.map((childPage) => (
                          <FooterNavSubItem key={childPage.slug}>
                            <NavigationLink slug={childPage.slug ?? ''}>
                              <>
                                {theme?.navLinkIcons && (
                                  <Icon.AngleRight
                                    color={theme.footerColor}
                                    aria-hidden="true"
                                    className="me-1"
                                  />
                                )}
                                {childPage.name}
                              </>
                            </NavigationLink>
                          </FooterNavSubItem>
                        ))}
                      </FooterSubnav>
                    </>
                  )}
                </FooterNavItem>
              ))}
          </FooterNavItems>
        </FooterNav>
        <UtilitySection>
          <UtilityColumn>
            <UtilityItem>
              <OrgTitle>
                {ownerUrl ? (
                  <a href={ownerUrl} target="_blank" rel="noreferrer">
                    {theme?.navLinkIcons && (
                      <Icon.AngleRight
                        color={theme.footerColor}
                        aria-hidden="true"
                        className="me-1"
                      />
                    )}
                    {ownerName}
                  </a>
                ) : (
                  ownerName
                )}
              </OrgTitle>
            </UtilityItem>
            {ownerLinks &&
              ownerLinks.map((page) => (
                <UtilityItem key={page.url}>
                  <NavigationLink slug={page.url}>
                    {theme?.navLinkIcons && (
                      <Icon.AngleRight
                        color={theme.footerColor}
                        aria-hidden="true"
                        className="me-1"
                      />
                    )}
                    {page.title}
                  </NavigationLink>
                </UtilityItem>
              ))}
          </UtilityColumn>
          <UtilityColumn>
            {utilityLinks &&
              utilityLinks.map((page) => (
                <UtilityItem key={page.id}>
                  <NavigationLink slug={page.slug}>
                    {page.icon && (
                      <Icon
                        name={page.icon as ValidIconName}
                        color={theme.footerColor}
                        aria-hidden="true"
                        className="me-1"
                      />
                    )}
                    {page.name}
                  </NavigationLink>
                </UtilityItem>
              ))}
            {showUiLogin && (
              <UtilityItem>
                <StyledButton
                  disabled={isAuthLoading}
                  variant="link"
                  onClick={() =>
                    isAuthenticated ? handleSignOut() : void signIn('watch-oidc-provider')
                  }
                >
                  {isAuthLoading ? (
                    <CircularProgress size="1rem" color="inherit" />
                  ) : isAuthenticated ? (
                    <BoxArrowRight color={theme.footerColor} aria-hidden="true" className="me-1" />
                  ) : (
                    <Icon.Lock color={theme.footerColor} aria-hidden="true" className="me-1" />
                  )}
                  {isAuthenticated ? t('ui-sign-out') : t('ui-sign-in')}
                </StyledButton>
              </UtilityItem>
            )}
            <UtilityItem>
              <TopButton type="button" onClick={scrollToTop}>
                {t('back-to-top')}{' '}
                <Icon.ArrowUp
                  color={theme.footerColor}
                  aria-hidden="true"
                  width="1.25em"
                  height="1.25em"
                />
              </TopButton>
            </UtilityItem>
          </UtilityColumn>
        </UtilitySection>
        <BaseSection>
          <BaseColumn>
            {copyrightText ? (
              <BaseItem>
                &copy;
                {copyrightText}
              </BaseItem>
            ) : null}
            {creativeCommonsLicense ? <BaseItem>{creativeCommonsLicense}</BaseItem> : null}
          </BaseColumn>
          <BaseColumn>
            {additionalLinks &&
              additionalLinks.map((page) => {
                if (page.crossPlanLink) {
                  return (
                    <BaseLink key={page.slug}>
                      <NavigationLink slug={absoluteLink(page.viewUrl ?? '', page.slug ?? '')}>
                        {page.name}
                      </NavigationLink>
                    </BaseLink>
                  );
                } else {
                  return (
                    <BaseLink key={page.slug}>
                      <NavigationLink slug={page.slug ?? page.url ?? ''}>
                        {page.name}
                      </NavigationLink>
                    </BaseLink>
                  );
                }
              })}
            <BaseLink>
              {t('published-on')}{' '}
              <a href="https://kausal.tech" target="_blank" rel="noreferrer">
                Kausal Watch
              </a>
            </BaseLink>
          </BaseColumn>
        </BaseSection>
      </Container>
      <SecondFooter>
        <Container>
          <FooterExtras>
            {fundingInstruments?.length > 0 && (
              <FundingInstruments>
                <FundingHeader>{t('supported-by')}</FundingHeader>
                {fundingInstruments.map((funder) => (
                  <FundingInstrumentContainer key={funder.id}>
                    <a href={funder.link ?? undefined} target="_blank" rel="noreferrer">
                      <SVG
                        src={getThemeStaticURL(funder.logo)}
                        preserveAspectRatio="xMidYMid meet"
                        title={funder.name}
                      />
                    </a>
                  </FundingInstrumentContainer>
                ))}
              </FundingInstruments>
            )}
            {/* If we have more than 4 otherLogos render them smaller  */}
            {otherLogos?.length > 0 && (
              <FundingInstruments $wrap={otherLogos.length > 4}>
                {otherLogos.map((logo) => (
                  <FundingInstrumentContainer key={logo.id} $small={otherLogos.length > 4}>
                    <a
                      href={logo.link ? logo.link : '#'}
                      target={logo.link ? '_blank' : '_self'}
                      rel={logo.link ? 'noreferrer' : ''}
                    >
                      <SVG
                        src={getThemeStaticURL(logo.logo)}
                        preserveAspectRatio="xMidYMid meet"
                        title={logo.name}
                        style={{ display: 'block' }}
                      />
                    </a>
                  </FundingInstrumentContainer>
                ))}
              </FundingInstruments>
            )}
            {footerStatement && (
              <FooterStatement dangerouslySetInnerHTML={{ __html: footerStatement }} />
            )}
          </FooterExtras>
        </Container>
      </SecondFooter>
    </StyledFooter>
  );
}

export default SiteFooter;
