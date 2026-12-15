import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import { getThemeStaticURL } from '@common/themes/theme';

import type {
  ActionUpdatesQuery,
  ActionUpdatesQueryVariables,
} from '@/common/__generated__/graphql';
import RichText from '@/components/common/RichText';
import { Col, Row } from '@/components/common/layout/LayoutGrid';
import dayjs from '../../common/dayjs';
import { usePlan } from '../../context/plan';

const ActionUpdate = styled.article`
  padding: ${(props) => props.theme.spaces.s100};
  margin: 0 0 ${(props) => props.theme.spaces.s150};
  background: ${(props) => props.theme.themeColors.white};
  border: 2px solid ${(props) => props.theme.themeColors.light};
  border-radius: ${(props) => props.theme.cardBorderRadius};
`;

const ActionUpdateHeader = styled.header`
  h3 {
    font-size: ${(props) => props.theme.fontSizeMd};
    line-height: ${(props) => props.theme.lineHeightMd};
  }
`;

const AuthorAvatar = styled.img`
  width: ${(props) => props.theme.spaces.s300};
  height: ${(props) => props.theme.spaces.s300};
  margin-right: ${(props) => props.theme.spaces.s050};
`;

const AuthorName = styled.div`
  font-weight: ${(props) => props.theme.fontWeightBold};
`;

const UpdateDate = styled.div`
  font-size: ${(props) => props.theme.fontSizeSm};
  font-family: ${(props) => `${props.theme.fontFamilyTiny}, ${props.theme.fontFamilyFallback}`};
  font-weight: ${(props) => props.theme.fontWeightNormal};
  color: ${(props) => props.theme.themeColors.dark};
`;

const GET_ACTION_UPDATES: TypedDocumentNode<ActionUpdatesQuery, ActionUpdatesQueryVariables> = gql`
  query ActionUpdates($plan: ID!, $id: ID!) {
    action(plan: $plan, id: $id) {
      id
      statusUpdates {
        id
        title
        date
        author {
          id
          firstName
          lastName
          avatarUrl(size: "150x150")
        }
        content
      }
    }
  }
`;

type StatusUpdate = NonNullable<ActionUpdatesQuery['action']>['statusUpdates'][number];

function ActionStatusUpdate(props: StatusUpdate) {
  const { author = null, date, title, content } = props;

  const theme = useTheme();

  const defaultAvatarUrl = getThemeStaticURL(theme.defaultAvatarOrgImage);

  return (
    <ActionUpdate>
      <ActionUpdateHeader>
        <div className="mb-3">
          <AuthorAvatar
            src={author?.avatarUrl || defaultAvatarUrl}
            className="rounded-circle"
            alt={author ? `${author.firstName} ${author.lastName}` : 'Author'}
          />
          <div>
            <AuthorName>{author ? `${author.firstName} ${author.lastName}` : 'Author'}</AuthorName>
            <UpdateDate>
              <time dateTime={date}>{dayjs(date).format('L')}</time>
            </UpdateDate>
          </div>
        </div>
        <h3>{title}</h3>
      </ActionUpdateHeader>
      <RichText html={content} />
    </ActionUpdate>
  );
}

function ActionUpdatesList({ id }: { id: string }) {
  const t = useTranslations();
  const plan = usePlan();
  const { loading, error, data } = useQuery(GET_ACTION_UPDATES, {
    variables: { id, plan: plan.identifier },
  });

  if (loading) return <span>{t('loading')}</span>;
  if (error) return <span>{error.message}</span>;
  const action = data?.action;
  if (!action) return null;

  return (
    <Row>
      {action.statusUpdates.map((update) => (
        <Col sm="12" key={update.id}>
          <ActionStatusUpdate {...update} />
        </Col>
      ))}
    </Row>
  );
}

export default ActionUpdatesList;
