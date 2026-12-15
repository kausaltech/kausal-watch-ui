'use client';

import { useLayoutEffect, useState } from 'react';

import { Global, css, useTheme } from '@emotion/react';
import styled from '@emotion/styled';

import { useReactiveVar } from '@apollo/client/react';
import { useTranslations } from 'next-intl';

import {
  activeGoalVar,
  activeScenarioVar,
  showSettingsPanelVar,
  yearRangeVar,
} from '@common/apollo/paths-cache';

import { useHydrated } from '@/common/hooks/use-hydrated';
import Button from '@/components/common/Button';
import Icon from '@/components/common/Icon';
import { usePaths } from '@/context/paths/paths';
import {
  getDefaultGoal,
  getInitialScenario,
  getInitialYearRange,
} from '@/utils/paths/paths-settings';
import CompleteSettings from './CompleteSettings';
import MediumSettings from './MediumSettings';

const Spacer = styled.div`
  // Add space under footer for approximate height of the settings panel
  height: 120px;
  background-color: ${(props) => props.theme.themeColors.dark};
`;

/** Heights of the panel in its medium mode, on wide and narrow screens */
const PANEL_MD_HEIGHT = '7.5rem';
const PANEL_MD_HEIGHT_NARROW = '6rem';

const FixedPanel = styled.aside`
  position: fixed;
  z-index: 500;
  left: 0;
  bottom: 0;
  width: 100%;
  background-color: ${(props) => props.theme.graphColors.grey000};
  color: ${(props) => props.theme.graphColors.grey090};
  box-shadow: 0 0 4px 4px rgba(20, 20, 20, 0.05);
  transition: height 0.25s;

  &.panel-md {
    height: ${PANEL_MD_HEIGHT};

    ${(props) => props.theme.breakpoints.down('md')} {
      height: ${PANEL_MD_HEIGHT_NARROW};
    }
  }

  &.panel-lg {
    height: 95%;
  }
`;

const StyledSettingsButton = styled(Button)`
  font-weight: ${({ theme }) => theme.fontWeightNormal};
  position: absolute;
  background-color: ${(props) => props.theme.themeColors.white} !important;
  z-index: 25;
  height: 2.5rem;
  border-radius: 1.25rem;
  padding: ${({ theme }) => `0 ${theme.spaces.s050}`};
  top: -1.5rem;
  right: 6px;
  box-shadow: 3px 3px 12px rgba(33, 33, 33, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background-color: ${(props) => props.theme.graphColors.grey030};
  }
`;

const StyledButtonLabel = styled.span`
  margin-left: ${({ theme }) => theme.spaces.s050};
  font-size: ${({ theme }) => theme.fontSizeSm};
`;

// The reactive variables outlive navigation. Seed them once per model, even
// on pages that don't show controls, before the scenario query publishes data.
let initializedInstanceId: string | undefined;

export default function SettingsPanelFull() {
  const paths = usePaths();
  const theme = useTheme();
  const showOnPage = useReactiveVar(showSettingsPanelVar);
  const hydrated = useHydrated();

  useLayoutEffect(() => {
    if (!paths || paths.instance.id === 'unknown') return;
    const { instance, scenarios } = paths;
    if (initializedInstanceId === instance.id) return;
    initializedInstanceId = instance.id;
    activeGoalVar(getDefaultGoal(instance.goals) ?? null);
    activeScenarioVar(getInitialScenario(scenarios) ?? null);
    yearRangeVar(getInitialYearRange(instance));
  }, [paths]);

  if (!paths || paths.instance.id === 'unknown' || theme.settings.paths.disableScenarioEditing) {
    return null;
  }

  // The server streams the compact panel before the page signals visibility.
  if (hydrated && theme.settings.paths.allowHidingSettingsPanel && !showOnPage) return null;

  // Hiding the panel or changing models resets only its local expansion state.
  return <SettingsPanel key={paths.instance.id} />;
}

function SettingsPanel() {
  const t = useTranslations();
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <Spacer />
      {!expanded && (
        // Keeps focused elements clear of the panel when the page scrolls to them
        <Global
          styles={css`
            html {
              scroll-padding-bottom: ${PANEL_MD_HEIGHT};

              ${theme.breakpoints.down('md')} {
                scroll-padding-bottom: ${PANEL_MD_HEIGHT_NARROW};
              }
            }
          `}
        />
      )}
      <FixedPanel className={expanded ? 'panel-lg' : 'panel-md'} aria-label={t('all-settings')}>
        <StyledSettingsButton
          color="secondary"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
        >
          <Icon name={expanded ? 'angle-down' : 'gear'} />
          <StyledButtonLabel>
            {expanded ? t('settings-collapse') : t('settings-expand')}
          </StyledButtonLabel>
        </StyledSettingsButton>
        {expanded ? <CompleteSettings /> : <MediumSettings />}
      </FixedPanel>
    </>
  );
}
