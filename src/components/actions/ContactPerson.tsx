import { useState } from 'react';

import Collapse from '@mui/material/Collapse';
import { css, useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import { getThemeStaticURL } from '@common/themes/theme';

import {
  type ContactDetailsQuery,
  type ContactDetailsQueryVariables,
  type PlanContextFragment,
  PlanFeaturesContactPersonsPublicData,
} from '@/common/__generated__/graphql';
import Button from '@/components/common/Button';
import Icon from '@/components/common/Icon';
import { usePlan } from '@/context/plan';

type PersonProps = {
  $isLeader: boolean;
  $withoutAvatar: boolean;
};

const Person = styled.div<PersonProps>`
  display: flex;
  margin-top: 1em;
  padding-bottom: 1em;
  border-bottom: 2px solid ${(props) => props.theme.themeColors.light};
  img {
    border: 2px solid ${(props) => props.theme.themeColors.light};
  }

  ${(props) =>
    props.$isLeader &&
    css`
      img {
        border: 4px solid ${props.theme.brandDark};
      }
    `}

  ${(props) =>
    props.$withoutAvatar &&
    props.$isLeader &&
    css`
      border-left: 5px solid ${props.theme.brandDark};
    `}
`;

const PersonDetails = styled.div`
  margin-left: 1em;
`;

const Name = styled.div`
  line-height: ${(props) => props.theme.lineHeightSm};
  margin-bottom: 0.5em;
  font-weight: ${(props) => props.theme.fontWeightBold};
`;

const PersonRole = styled.div`
  margin-bottom: 0.5em;
  color: ${(props) => props.theme.themeColors.dark};
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  font-weight: ${(props) => props.theme.fontWeightBold};
  line-height: ${(props) => props.theme.lineHeightSm};
`;

const PersonOrg = styled.div`
  margin-bottom: 1em;
  color: ${(props) => props.theme.themeColors.dark};
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  line-height: ${(props) => props.theme.lineHeightSm};
`;

type AvatarProps = {
  src?: string;
  $hasAvatar: boolean;
  $isLeader: boolean;
};

const Avatar = styled.div<AvatarProps>`
  width: 5em;
  height: 5em;
  flex-shrink: 0;
  border-radius: 50%;
  background-color: transparent;
  background-size: cover;
  background-position: center;
  background-image: ${(props) => `url(${props.src})`};
  border: ${(props) =>
    props.$isLeader
      ? `4px solid ${props.theme.brandDark}`
      : `2px solid ${props.theme.themeColors.light}`};
`;

const Address = styled.address`
  margin-top: 1em;
  margin-bottom: 0;
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
`;

const CollapseButton = styled(Button)`
  font-weight: ${({ theme }) => theme.fontWeightNormal};
  padding: 0;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
    background-color: transparent;
  }
`;

const GET_CONTACT_DETAILS: TypedDocumentNode<ContactDetailsQuery, ContactDetailsQueryVariables> =
  gql`
    query ContactDetails($id: ID!, $plan: ID!) {
      person(id: $id, plan: $plan) {
        id
        email
        organization {
          id
          name
          ancestors {
            id
            name
            classification {
              id
              name
            }
          }
        }
      }
    }
  `;

interface ContactDetailsProps {
  id: string;
  plan: PlanContextFragment;
}

interface ContactDetailsProps {
  id: string;
  plan: PlanContextFragment;
}

function ContactDetails({ id }: ContactDetailsProps) {
  const plan = usePlan();
  const t = useTranslations();
  const planIdentifier = plan.identifier;
  const { loading, error, data } = useQuery(GET_CONTACT_DETAILS, {
    variables: { id, plan: planIdentifier },
  });

  if (error) return <span>{error.message}</span>;
  if (loading || !data) return <span>{t('loading')}</span>;
  const { person } = data;
  if (!person) return null;

  let orgAncestors: { id: string; name: string }[] = [];

  if (person.organization && person.organization.ancestors) {
    orgAncestors = person.organization.ancestors
      .filter(
        (org): org is NonNullable<typeof org> =>
          org !== null &&
          org.classification?.name !== 'Valtuusto' &&
          org.classification?.name !== 'Hallitus'
      )
      .map((org) => {
        return {
          id: org.id,
          name: org.name,
        };
      });
    orgAncestors.push({
      id: person.organization.id,
      name: person.organization.name,
    });
  } else {
    orgAncestors = [];
  }

  return (
    <div className="mt-2">
      {plan.features.contactPersonsShowOrganizationAncestors && orgAncestors.length > 1 && (
        <PersonOrg>
          {orgAncestors.map((item, idx) => (
            <span key={item.id}>
              {item.name}
              {idx < orgAncestors.length - 1 ? ' / ' : ''}
            </span>
          ))}
        </PersonOrg>
      )}
      <Address>
        {t('email')}: <a href={`mailto:${person.email}`}>{person.email}</a>
      </Address>
    </div>
  );
}

type ContactPersonProps = {
  person: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
    title?: string | null;
    organization?: {
      name?: string;
    };
  };
  leader?: boolean;
};

function ContactPerson({ person, leader = false }: ContactPersonProps) {
  const plan = usePlan();
  const t = useTranslations();
  const [collapse, setCollapse] = useState(false);
  const fullName = `${person.firstName} ${person.lastName}`;
  const role = leader ? t('contact-person-main') : '';
  const withoutAvatar = !plan.features.contactPersonsShowPicture;
  const theme = useTheme();
  const hasAvatar = Boolean(person.avatarUrl);

  return (
    <Person $isLeader={leader} $withoutAvatar={withoutAvatar}>
      {plan.features.contactPersonsShowPicture ? (
        <>
          <Avatar
            role="img"
            src={person.avatarUrl || getThemeStaticURL(theme.defaultAvatarUserImage)}
            $hasAvatar={hasAvatar}
            $isLeader={leader}
            aria-label={`${role} ${fullName}`}
          />
        </>
      ) : (
        <span className="visually-hidden">{`${role} ${fullName}`}</span>
      )}
      <PersonDetails>
        <Name>{fullName}</Name>
        <PersonRole>{person.title}</PersonRole>
        {person.organization && <PersonOrg>{person.organization.name}</PersonOrg>}
        {plan.features.contactPersonsPublicData === PlanFeaturesContactPersonsPublicData.All && (
          <CollapseButton
            onClick={() => setCollapse(!collapse)}
            variant="link"
            size="small"
            aria-expanded={collapse}
            aria-controls={`contact-${person.id}`}
          >
            {t('contact-info')}
            <Icon name={collapse ? 'angle-down' : 'angle-right'} />
          </CollapseButton>
        )}
        <Collapse in={collapse} id={`contact-${person.id}`}>
          {collapse && <ContactDetails id={person.id} plan={plan} />}
        </Collapse>
      </PersonDetails>
    </Person>
  );
}

export default ContactPerson;
