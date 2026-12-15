import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';

import DropDown from '@/components/common/DropDown';

const CompareChooser = styled.div`
  display: flex;
  justify-content: flex-start;
  gap: ${(props) => props.theme.spaces.s100};
  margin-top: ${(props) => props.theme.spaces.s200};
  padding: ${(props) => props.theme.spaces.s050} ${(props) => props.theme.spaces.s150};
  background-color: ${(props) => props.theme.themeColors.light};
`;

const CompareFrom = styled.div`
  flex: 0 1 220px;
`;

const CompareTo = styled.div`
  flex: 0 1 220px;
`;

type IndicatorComparisonSelectProps = {
  handleChange: (value: string | undefined) => void;
  currentValue?: string;
  options: { id: string; name: string }[];
  defaultOrg: { name: string };
};

const IndicatorComparisonSelect = (props: IndicatorComparisonSelectProps) => {
  const { handleChange, currentValue, options, defaultOrg } = props;
  const t = useTranslations();

  return (
    <CompareChooser>
      <CompareFrom>
        <DropDown
          label={t('indicator-compare-source')}
          id="compare-from"
          name="compare-from"
          disabled
        >
          <option value="">{defaultOrg.name}</option>
        </DropDown>
      </CompareFrom>
      <CompareTo>
        <DropDown
          label={t('indicator-compare-to')}
          id="compare-select"
          name="compare-select"
          value={currentValue || ''}
          onChange={(event) => handleChange(event.target.value || undefined)}
        >
          <option value="">-</option>
          {options.map((opt) => (
            <option value={opt.id} key={opt.id}>
              {opt.name}
            </option>
          ))}
        </DropDown>
      </CompareTo>
    </CompareChooser>
  );
};

export default IndicatorComparisonSelect;
