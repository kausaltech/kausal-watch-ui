import defaultTheme from '../../../public/static/themes/default/theme.json';
import Icon from '../../components/common/Icon';
import { render } from '../test-utils';

describe('<Icon />', () => {
  it('renders the Icon with the correct class', () => {
    const { container } = render(<Icon name="arrow-right" />);
    const icon = container.firstChild;

    expect(icon).toHaveClass('icon');
  });

  it('renders the Icon with custom className', () => {
    const { container } = render(<Icon name="arrow-right" className="custom-icon" />);
    const icon = container.firstChild;

    expect(icon).toHaveClass('custom-icon');
  });

  it('renders the correct icon using the name prop', () => {
    const { container } = render(<Icon name="arrow-right" />);
    const useElement = container.querySelector('use');

    expect(useElement).toHaveAttribute(
      'href',
      `/static/themes/${defaultTheme.iconSpriteFile}#arrow-right`
    );
  });

  it('shares the sprite across named icon components', () => {
    const { container } = render(
      <>
        <Icon.Calendar />
        <Icon.ArrowRight />
      </>
    );
    const refs = Array.from(container.querySelectorAll('use'), (use) => use.getAttribute('href'));
    expect(refs).toEqual(
      ['calendar', 'arrow-right'].map(
        (name) => `/static/themes/${defaultTheme.iconSpriteFile}#${name}`
      )
    );
  });

  it('applies the provided color', () => {
    const { container } = render(<Icon name="arrow-right" color="red" />);
    const useElement = container.querySelector('use');

    expect(useElement).toHaveAttribute('fill', 'red');
    expect(useElement).toHaveAttribute('color', 'red');
  });

  it('sets aria-hidden and focusable attributes correctly when alt is provided', () => {
    const { container } = render(<Icon name="arrow-right" alt="Right Arrow" />);
    const icon = container.firstChild;

    expect(icon).toHaveAttribute('aria-hidden', 'false');
    expect(icon).toHaveAttribute('focusable', 'true');
  });

  it('renders the correct title when alt is provided', () => {
    const { getByTitle } = render(<Icon name="arrow-right" alt="Right Arrow" />);

    const title = getByTitle('Right Arrow');
    expect(title).toBeInTheDocument();
  });
});
