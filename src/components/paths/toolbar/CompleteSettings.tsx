import { useState } from 'react';

import Collapse from '@mui/material/Collapse';
import styled from '@emotion/styled';

import { useTranslations } from 'next-intl';

import { yearRangeVar } from '@common/apollo/paths-cache';

import Button from '@/components/common/Button';
import { CardBody } from '@/components/common/CardParts';
import Icon from '@/components/common/Icon';
import { Col, Container, Row } from '@/components/common/layout/LayoutGrid';
import GoalSelector from '@/components/paths/GoalSelector';
import RangeSelector from '@/components/paths/RangeSelector';
import ScenarioSelector from '@/components/paths/ScenarioSelector';
import GoalOutcomeBar from '@/components/paths/toolbar/GoalOutcomeBar';
import { usePaths } from '@/context/paths/paths';
import {
  useActiveGoal,
  useActiveScenario,
  useYearRange,
} from '@/utils/paths/hooks/usePathsSettings';
import NormalizationWidget from '../NormalizationWidget';

const SettingsHeader = styled.div`
  padding: 1rem 0;
  background-color: ${(props) => props.theme.graphColors.grey010};

  h2 {
    font-size: ${(props) => props.theme.fontSizeLg};
  }
`;

const SettingsContent = styled.div`
  width: 100%;
  height: 100%;
  padding: 2rem 0 6rem;
  background-color: ${(props) => props.theme.graphColors.grey020};
  overflow-y: scroll;
`;

const DisplaySettings = styled.div``;

const SettingsSection = styled.div`
  margin-bottom: 1rem;
`;

const Widget = styled.div`
  margin-bottom: 2rem;
`;

const AccordionHeader = styled(Button)`
  font-weight: ${({ theme }) => theme.fontWeightNormal};
  display: flex;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  border-radius: 0;
  //border-bottom: 2px solid ${(props) => props.theme.graphColors.grey050};
  border-top: none;
  border-left: none;
  border-right: none;
  background-color: ${(props) => props.theme.graphColors.grey000};
  color: ${(props) => props.theme.graphColors.grey090};
  //box-shadow: 0 0 4px 4px rgba(20,20,20,0.05);
  //border-top: 2px solid ${(props) => props.theme.graphColors.grey050};

  &:hover,
  &:active,
  &:focus {
    background-color: ${(props) => props.theme.graphColors.grey010} !important;
    color: ${(props) => props.theme.graphColors.grey090} !important;
  }
`;

const Card = styled.div`
  background-color: ${(props) => props.theme.graphColors.grey000};
  padding: 1rem;
`;

const CompleteSettings = () => {
  const t = useTranslations();
  const [isDisplayOpen, setIsDisplayOpen] = useState(true);
  const [isScenarioOpen, setIsScenarioOpen] = useState(true);
  const paths = usePaths();
  const instance = paths?.instance;
  const activeScenario = useActiveScenario();
  const fixedYears = useActiveGoal()?.separateYears;
  const yearRange = useYearRange();
  const hasNormalizations = !!paths?.availableNormalizations.length;

  if (!instance) return null;
  const nrGoals = instance.goals.length;

  return (
    <>
      <SettingsHeader>
        <Container fluid="lg">
          <h2>{t('all-settings')}</h2>
        </Container>
      </SettingsHeader>
      <SettingsContent>
        <Container fluid="lg">
          <SettingsSection>
            <AccordionHeader
              color="primary"
              id="display-toggler"
              onClick={() => setIsDisplayOpen(!isDisplayOpen)}
              aria-expanded={isDisplayOpen}
              aria-controls="display-settings"
            >
              <h4>{t('display')}</h4>
              <Icon name="angle-down" width="24px" height="24px" />
            </AccordionHeader>
            <Collapse in={isDisplayOpen} id="display-settings">
              <Card>
                <CardBody>
                  <DisplaySettings>
                    <Row>
                      <Col md="5">
                        <h5>{t('comparing-years')}</h5>
                        {fixedYears ? (
                          fixedYears.join(', ')
                        ) : (
                          <RangeSelector
                            min={instance.minimumHistoricalYear}
                            max={instance.modelEndYear}
                            referenceYear={instance.referenceYear}
                            value={yearRange}
                            onChange={yearRangeVar}
                          />
                        )}
                      </Col>
                      {hasNormalizations && (
                        <Col md="3">
                          <h5>{t('normalization')}</h5>
                          <NormalizationWidget />
                        </Col>
                      )}
                      {nrGoals > 1 && (
                        <Col md="4">
                          <h5>{t('target-climate')}</h5>
                          <GoalSelector />
                        </Col>
                      )}
                    </Row>
                  </DisplaySettings>
                </CardBody>
              </Card>
            </Collapse>
          </SettingsSection>
          <SettingsSection>
            <AccordionHeader
              color="primary"
              id="scenario-toggler"
              onClick={() => setIsScenarioOpen(!isScenarioOpen)}
              aria-expanded={isScenarioOpen}
              aria-controls="scenario-settings"
            >
              <h4>
                {t('scenario')}: {activeScenario?.name}
              </h4>
              <Icon name="angle-down" width="24px" height="24px" />
            </AccordionHeader>
            <Collapse in={isScenarioOpen} id="scenario-settings">
              <Card>
                <CardBody>
                  <Widget>
                    <h5>{t('change-scenario')}</h5>
                    <ScenarioSelector disabled={!!fixedYears} />
                  </Widget>
                  {/* TODO: Global parameters when requested */}
                </CardBody>
              </Card>
            </Collapse>
          </SettingsSection>
          {!fixedYears && (
            <SettingsSection>
              <GoalOutcomeBar />
            </SettingsSection>
          )}
        </Container>
      </SettingsContent>
    </>
  );
};

export default CompleteSettings;
