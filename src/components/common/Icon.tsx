'use client';

import type { JSX } from 'react';

import { AvailableIcons, type IconComponentName } from '@kausal/themes/icons.js';

import ThemeIcon, { type ThemeIconProps } from '@common/components/ThemeIcon';

export { AvailableIcons };
export type { IconName as ValidIconName } from '@kausal/themes/icons.js';

type Props = Omit<ThemeIconProps, 'name'>;

const namedIcons = Object.fromEntries(
  Object.entries(AvailableIcons).map(([key, name]) => [
    key,
    (props: Props) => <ThemeIcon {...props} name={name} />,
  ])
) as Record<IconComponentName, (props: Props) => JSX.Element>;

export default Object.assign(ThemeIcon, namedIcons);
