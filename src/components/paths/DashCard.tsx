import type { ReactNode, Ref } from 'react';

import styled from '@emotion/styled';

import { CardBody } from '@/components/common/CardParts';

const CardWithState = styled.div`
  position: relative;
  border: 0;
  border-radius: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 170px;

  .card-body {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 0.5rem 0.5rem 0.5rem 1.5rem;
  }

  &.open,
  &.root {
    color: ${({ theme }) => theme.textColor.tertiary};
    background-color: white;

    h2 {
      color: ${({ theme }) => theme.textColor.tertiary};
    }
  }

  &.inactive,
  &.closed {
    color: ${({ theme }) => theme.textColor.secondary};
    background-color: white;

    h2 {
      color: ${({ theme }) => theme.textColor.secondary};
    }
  }

  &.open.hovered {
    color: ${({ theme }) => theme.textColor.secondary};
    //border-color: ${(props) => props.color};

    h2 {
      color: ${({ theme }) => theme.textColor.secondary};
    }

    &::after {
      content: '';
      position: absolute;
      width: 100%;
      height: 36px;
      background-color: white;
      bottom: -36px;
      left: 0;
    }
  }

  &.active.hovered:after {
    display: none;
  }

  &.active.open,
  &.root {
    position: relative;
    color: ${({ theme }) => theme.textColor.secondary};
    background-color: ${({ theme }) => theme.cardBackground.secondary};
    // border-radius: ${(props) => props.theme.cardBorderRadius} ${(props) =>
      props.theme.cardBorderRadius} 0 0;
    padding-bottom: 36px;
    box-shadow: 3px 3px 12px rgba(33, 33, 33, 0.15);

    h2 {
      color: ${({ theme }) => theme.textColor.secondary};
    }
  }
`;

type DashCardProps = {
  children: ReactNode;
  state: 'open' | 'closed';
  hovered: boolean;
  active: boolean;
  color: string;
  refProp: Ref<HTMLDivElement>;
};

const DashCard = (props: DashCardProps) => {
  const { children, state, hovered, active, color, refProp } = props;

  return (
    <CardWithState
      className={`card ${state} ${hovered ? 'hovered' : ''}  ${active ? 'active' : ''}`}
      color={color}
      ref={refProp}
    >
      <CardBody>{children}</CardBody>
    </CardWithState>
  );
};

export default DashCard;
