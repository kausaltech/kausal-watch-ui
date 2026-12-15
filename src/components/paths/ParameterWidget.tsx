import { useState } from 'react';

import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { type TypedDocumentNode, gql } from '@apollo/client';
import { captureException, captureMessage } from '@sentry/nextjs';
import { useTranslations } from 'next-intl';
import { Range, getTrackBackground } from 'react-range';

import type {
  ActionParameterFragment,
  SetParameterMutation,
  SetParameterMutationVariables,
} from '@/common/__generated__/paths/graphql';
import Button from '@/components/common/Button';
import Icon from '@/components/common/Icon';
import Tooltip from '@/components/common/Tooltip';
import { usePathsMutation } from '@/utils/paths/hooks/usePathsApollo';

const RangeWrapper = styled.div`
  display: flex;
  max-width: 320px;
`;

const WidgetWrapper = styled.div`
  font-size: 0.8rem;

  .form-check-input {
    border-color: ${(props) => props.theme.themeColors.dark};
    &:checked {
      background-color: ${(props) => props.theme.brandDark};
      border-color: ${(props) => props.theme.brandDark};
    }
  }

  .form-check-label {
    margin-left: 0.5rem;
    line-height: 1;
  }
`;

const SwitchWrapper = styled.span`
  /* This wrapper is the tooltip anchor and hover target (a disabled input can't
     receive pointer events). Bootstrap floats .form-check-input out of the flow,
     which would leave this box empty, so float the wrapper instead and unfloat
     the input inside it. The margin matches .form-switch's input margin. */
  float: left;
  margin-left: -2.5em;

  && .form-check-input {
    float: none;
    margin-left: 0;
  }
`;

const RangeValue = styled.div`
  display: flex;
  white-space: nowrap;
  min-width: 75px;
  margin-left: 1rem;
  line-height: 3;
`;

const Thumb = styled.div`
  height: 20px;
  width: 20px;
  border-radius: 16px;
  background-color: ${({ theme }) => theme.brandDark};
  color: white;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0px 2px 6px #aaa;
`;

const StyledResetButton = styled(Button)`
  padding: 0;
`;

type NumberParameter = Extract<ActionParameterFragment, { __typename: 'NumberParameterType' }>;
type BoolParameter = Extract<ActionParameterFragment, { __typename: 'BoolParameterType' }>;
type EnableParameter = Omit<BoolParameter, '__typename'> & {
  __typename: 'EnableParameterType';
};
export type Parameter = ActionParameterFragment | EnableParameter;

type NumberChange = { parameterId: string; numberValue: number };
type BoolChange = { parameterId: string; boolValue: boolean };

const SET_PARAMETER: TypedDocumentNode<SetParameterMutation, SetParameterMutationVariables> = gql`
  mutation SetParameter(
    $parameterId: ID!
    $boolValue: Boolean
    $numberValue: Float
    $stringValue: String
  ) {
    setParameter(
      id: $parameterId
      boolValue: $boolValue
      numberValue: $numberValue
      stringValue: $stringValue
    ) {
      ok
      parameter {
        isCustomized
        ... on BoolParameterType {
          boolValue: value
          boolDefaultValue: defaultValue
        }
      }
    }
  }
`;

type NumberWidgetProps = {
  parameter: NumberParameter;
  initialValue: number;
  handleChange: (change: NumberChange, onError?: () => void) => void;
  loading: boolean;
};

const NumberWidget = ({ parameter, initialValue, handleChange, loading }: NumberWidgetProps) => {
  const t = useTranslations();
  const {
    id,
    numberDefaultValue: defaultValue,
    minValue: min,
    maxValue: max,
    isCustomized,
    description,
    unit,
    step,
  } = parameter;
  const theme = useTheme();
  // Keep the draft through the mutation, then follow the refreshed model.
  // Remounting the slider on each update would lose keyboard focus.
  const [draft, setDraft] = useState<{ initialValue: number; values: number[] } | null>(null);
  if (draft && draft.initialValue !== initialValue) setDraft(null);
  const values = draft?.values ?? [initialValue];

  if (min === null || max === null) return null;
  if (min >= max) {
    captureMessage('Invalid numeric parameter bounds', { level: 'warning', extra: { parameter } });
    return null;
  }

  return (
    <WidgetWrapper>
      <div>{description}</div>
      <RangeWrapper>
        <Range
          step={step ?? 1}
          min={min}
          max={max}
          values={values}
          disabled={loading}
          onChange={(values) => setDraft({ initialValue, values })}
          onFinalChange={([numberValue]) =>
            handleChange({ parameterId: id, numberValue }, () => setDraft(null))
          }
          renderTrack={({ props, children }) => (
            <div
              onMouseDown={props.onMouseDown}
              onTouchStart={props.onTouchStart}
              style={{
                ...props.style,
                height: '36px',
                display: 'flex',
                width: '100%',
              }}
            >
              <div
                ref={props.ref}
                style={{
                  height: '5px',
                  width: '100%',
                  borderRadius: '4px',
                  background: getTrackBackground({
                    values,
                    colors: [theme.brandDark, theme.graphColors.grey030],
                    min,
                    max,
                  }),
                  alignSelf: 'center',
                }}
              >
                {children}
              </div>
            </div>
          )}
          renderThumb={({ props: { key, ...props } }) => (
            <Thumb key={key} {...props} aria-label={t('thumbSliderLabel')} />
          )}
        />
        <RangeValue>{`${values[0].toFixed(0)} ${unit?.htmlShort ?? ''}`}</RangeValue>
        {isCustomized && defaultValue !== null && (
          <StyledResetButton
            id="reset-button"
            variant="link"
            size="small"
            onClick={() => handleChange({ parameterId: id, numberValue: defaultValue })}
            aria-label={t('reset-button')}
          >
            <Icon name="version" />
          </StyledResetButton>
        )}
      </RangeWrapper>
    </WidgetWrapper>
  );
};

type BoolWidgetProps = {
  parameter: BoolParameter | EnableParameter;
  handleChange: (change: BoolChange) => void;
  loading: boolean;
  hideLabel?: boolean;
};

export const BoolWidget = (props: BoolWidgetProps) => {
  const { parameter, handleChange, loading, hideLabel = false } = props;
  const { id, boolValue, isCustomized, isCustomizable } = parameter;
  const t = useTranslations();

  const label = parameter.label || parameter.description || t('will_be_implemented');

  if (!isCustomizable) return null;
  return (
    <WidgetWrapper className="form-check form-switch">
      <Tooltip title={parameter.description || label}>
        <SwitchWrapper>
          <input
            className="form-check-input"
            type="checkbox"
            role="switch"
            /* The tooltip's ARIA attributes land on SwitchWrapper, not on this
               input, so with the label hidden the switch needs its own name. */
            aria-label={hideLabel ? parameter.description || label : undefined}
            id={id}
            name={id}
            checked={boolValue ?? undefined}
            onChange={() => handleChange({ parameterId: id, boolValue: !boolValue })}
            disabled={loading}
            style={{ transform: 'scale(1.5)' }}
          />
        </SwitchWrapper>
      </Tooltip>
      {!hideLabel && (
        <label className="form-check-label" htmlFor={id}>
          {label}
          {isCustomized ? '*' : ''}
        </label>
      )}
    </WidgetWrapper>
  );
};

type ParameterWidgetProps = {
  parameter: Parameter;
};

const ParameterWidget = (props: ParameterWidgetProps) => {
  const { parameter } = props;
  // The scenario selector updates the active scenario from the refetch
  const [setParameter, { loading: mutationLoading }] = usePathsMutation(SET_PARAMETER, {
    refetchQueries: 'active',
  });

  const handleUserSelection = (change: NumberChange | BoolChange, onError?: () => void) => {
    setParameter({
      variables: {
        boolValue: undefined,
        numberValue: undefined,
        stringValue: undefined,
        ...change,
      },
    }).catch((error: unknown) => {
      onError?.();
      captureException(error, { extra: { parameterId: change.parameterId } });
    });
  };

  switch (parameter.__typename) {
    case 'NumberParameterType':
      if (parameter.numberValue === null) {
        captureMessage('Missing numeric parameter value', {
          level: 'warning',
          extra: { parameter },
        });
        return null;
      }
      return (
        <NumberWidget
          parameter={parameter}
          initialValue={parameter.numberValue}
          handleChange={handleUserSelection}
          loading={mutationLoading}
        />
      );

    case 'StringParameterType':
      return <div>String</div>;

    case 'BoolParameterType':
      return (
        <BoolWidget
          parameter={parameter}
          handleChange={handleUserSelection}
          loading={mutationLoading}
        />
      );

    case 'EnableParameterType':
      return (
        <BoolWidget
          parameter={parameter}
          handleChange={handleUserSelection}
          loading={mutationLoading}
          hideLabel={true}
        />
      );

    default:
      return null;
  }
};

export default ParameterWidget;
