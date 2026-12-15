'use client';

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import styled from '@emotion/styled';

import SVG from 'react-inlinesvg';

type Definition = { id: string; viewBox?: string };
type IconRegistry = {
  icons: Map<string, Definition>;
  register: (src: string) => () => void;
};

const CategoryIcons = createContext<IconRegistry | null>(null);

// The same artwork can have different colors in different cards. Resolve the
// fill inside the <use> shadow tree, including paths with explicit fills.
const Artwork = styled(SVG)`
  &,
  path,
  stroke {
    fill: var(--category-icon-fill) !important;
  }
`;

function IconDefinition({
  src,
  id,
  onReady,
}: {
  src: string;
  id: string;
  onReady: (src: string, viewBox: string) => void;
}) {
  const ref = useRef<SVGElement>(null);
  return (
    <Artwork
      src={src}
      id={id}
      innerRef={ref}
      uniquifyIDs
      uniqueHash={id}
      title=""
      onLoad={() => {
        const svg = ref.current;
        if (!svg) return;
        // The referenced SVG handles its own origin. Give the outer SVG the
        // same proportions, including icons exported with only width and height.
        const box = svg
          .getAttribute('viewBox')
          ?.trim()
          .split(/[\s,]+/)
          .map(Number);
        const width = box?.[2] ?? parseFloat(svg.getAttribute('width') ?? '');
        const height = box?.[3] ?? parseFloat(svg.getAttribute('height') ?? '');
        onReady(src, width && height ? `0 0 ${width} ${height}` : '0 0 1 1');
      }}
    />
  );
}

export function CategoryIconProvider({ children }: { children: ReactNode }) {
  const prefix = useId();
  const nextId = useRef(0);
  const counts = useRef(new Map<string, number>());
  const [icons, setIcons] = useState(() => new Map<string, Definition>());

  // Only the first mount and last unmount of a URL change the definitions.
  const register = useCallback(
    (src: string) => {
      const users = counts.current;
      const count = users.get(src) ?? 0;
      users.set(src, count + 1);
      if (!count) {
        const id = `category-${prefix}-${nextId.current++}`;
        setIcons((current) => new Map(current).set(src, { id }));
      }
      return () => {
        const remaining = users.get(src)! - 1;
        if (remaining) {
          users.set(src, remaining);
        } else {
          users.delete(src);
          setIcons((current) => {
            const next = new Map(current);
            next.delete(src);
            return next;
          });
        }
      };
    },
    [prefix]
  );

  const onReady = useCallback((src: string, viewBox: string) => {
    setIcons((current) => {
      const icon = current.get(src);
      if (!icon || icon.viewBox === viewBox) return current;
      return new Map(current).set(src, { ...icon, viewBox });
    });
  }, []);

  return (
    <CategoryIcons.Provider value={{ icons, register }}>
      {icons.size > 0 && (
        <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
          <defs>
            {Array.from(icons, ([src, { id }]) => (
              <IconDefinition key={id} id={id} src={src} onReady={onReady} />
            ))}
          </defs>
        </svg>
      )}
      {children}
    </CategoryIcons.Provider>
  );
}

type Props = { src: string; className?: string; title?: string; preserveAspectRatio?: string };

export default function CategoryIcon({ src, title, ...props }: Props) {
  const registry = useContext(CategoryIcons);
  const register = registry?.register;
  useEffect(() => register?.(src), [register, src]);

  // Standalone cards can also render outside the plan layout.
  if (!registry) return <Artwork src={src} title={title} {...props} />;
  const icon = registry.icons.get(src);
  if (!icon?.viewBox) return null;
  return (
    <svg {...props} viewBox={icon.viewBox} aria-hidden={!title}>
      {title && <title>{title}</title>}
      <use href={`#${icon.id}`} width="100%" height="100%" />
    </svg>
  );
}
