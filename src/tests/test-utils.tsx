import type { ReactNode } from 'react';

import { ThemeProvider as MUIThemeProvider } from '@mui/material/styles';
import { ThemeProvider } from '@emotion/react';

import theme from '@kausal/themes/dist/themes/default/theme.json';
import { type RenderOptions, render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import { initializeMuiTheme } from '@common/themes/mui-theme/theme';

import a11yMessages from '../../locales/en/a11y.json';
import actionsMessages from '../../locales/en/actions.json';
import commonMessages from '../../locales/en/common.json';
import pathsMessages from '../../locales/en/paths.json';

const messages = { ...a11yMessages, ...actionsMessages, ...commonMessages, ...pathsMessages };
const muiTheme = initializeMuiTheme(theme);

const AllTheProviders = ({ children }: { children: ReactNode }) => {
  return (
    <NextIntlClientProvider locale={'en'} messages={messages}>
      <MUIThemeProvider theme={muiTheme}>
        <ThemeProvider theme={muiTheme}>{children}</ThemeProvider>
      </MUIThemeProvider>
    </NextIntlClientProvider>
  );
};

const customRender = (ui: ReactNode, options?: RenderOptions) =>
  render(ui, { wrapper: AllTheProviders, ...options });

// re-export everything
export * from '@testing-library/react';

// override render method
export { customRender as render };
