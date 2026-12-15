import { StrictMode } from 'react';

import { render, screen } from '@testing-library/react';

import CategoryIcon, { CategoryIconProvider } from '@/components/actions/CategoryIcon';

const icon = '<svg viewBox="2 1 20 10"><path id="shape" d="M2 1h20v10z"/></svg>';
const otherIcon = '<svg width="12" height="24"><path id="shape" d="M0 0h12v24z"/></svg>';

function Cards({ sources }: { sources: string[] }) {
  return (
    <StrictMode>
      <CategoryIconProvider>
        {sources.map((src, index) => (
          <CategoryIcon key={index} src={src} title={`Category ${index}`} />
        ))}
      </CategoryIconProvider>
    </StrictMode>
  );
}

it('shares artwork while keeping separate titles and releases the last reference', async () => {
  const { container, rerender } = render(<Cards sources={[icon, icon]} />);
  const first = await screen.findByTitle('Category 0');
  const second = screen.getByTitle('Category 1');
  const definition = container.querySelector('defs > svg');
  expect(container.querySelectorAll('path')).toHaveLength(1);
  for (const title of [first, second]) {
    const svg = title.parentElement;
    expect(svg).toHaveAttribute('viewBox', '0 0 20 10');
    expect(svg?.querySelector('use')).toHaveAttribute('href', `#${definition?.id}`);
  }

  rerender(<Cards sources={[icon]} />);
  expect(container.querySelector('defs > svg')).toBe(definition);
  rerender(<Cards sources={[]} />);
  expect(container.querySelector('defs')).toBeNull();
});

it('isolates internal IDs and handles changing sources', async () => {
  const { container, rerender } = render(<Cards sources={[icon, otherIcon]} />);
  await screen.findByTitle('Category 1');
  const paths = container.querySelectorAll('path');
  expect(paths).toHaveLength(2);
  expect(paths[0].id).not.toBe(paths[1].id);
  rerender(<Cards sources={[otherIcon]} />);
  expect(container.querySelectorAll('path')).toHaveLength(1);
  expect(screen.getByTitle('Category 0').parentElement).toHaveAttribute('viewBox', '0 0 12 24');
  expect(container.querySelector('use')).toHaveAttribute(
    'href',
    `#${container.querySelector('defs > svg')?.id}`
  );
});
