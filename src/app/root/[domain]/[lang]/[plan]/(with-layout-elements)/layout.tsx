import type { ReactNode } from 'react';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import PathsSettingsPanel from '@/components/paths/toolbar/PathsSettingsPanel';
import { getExtensionNavItems } from '@/extensions';

import { JsonLd } from './JsonLd';

type Props = {
  params: Promise<{ domain: string; lang: string; plan: string }>;
  children: ReactNode;
};

/**
 * Route group to support adding a header, footer and other
 * layout elements that shouldn't be applied to embeds.
 */
export default async function Layout(props: Props) {
  const params = await props.params;

  const { children } = props;
  const extensionNavItems = await getExtensionNavItems(params.plan, params.lang);

  return (
    <>
      <JsonLd domain={params.domain} />
      <div style={{ minHeight: '100vh' }}>
        <Header extensionNavItems={extensionNavItems} />
        {/* Focusable, so that the skip link moves keyboard and screen reader focus here */}
        <main id="main" tabIndex={-1} style={{ outline: 'none' }} data-testid="root-layout">
          {children}
        </main>
      </div>
      <Footer />
      <PathsSettingsPanel domain={params.domain} plan={params.plan} />
    </>
  );
}
