# CLAUDE.md

This file provides guidance to LLM agents when working with this codebase.

## Project Overview

**Kausal Watch UI** is a Next.js-based React web application for publishing, tracking, and visualizing municipal climate and sustainability action plans. It serves as the front-end for a multi-tenant SaaS platform that helps cities and organizations monitor environmental and sustainability goals.

**Key Features:**

- Action plan and indicator visualization dashboards
- Interactive charts (ECharts), maps (Mapbox), and graph visualizations (Cytoscape)
- Multi-tenant architecture with hostname-based plan resolution
- Internationalization supporting 15+ languages
- GraphQL data layer with Apollo Client
- Embeddable widgets for external portals
- Data export to CSV/Excel

## Docs Index

Detailed docs live in docs/. Read the relevant one before making changes in that area.

- docs/types.md - Conventions for type annotations
- docs/indicator-graph-unification.md - Feasibility and plan for rendering the default indicator graph and the chart blocks with one component
- docs/reactstrap-migration.md - How reactstrap was replaced with MUI and MUI breakpoints, and a pointer to the Bootstrap removal plan
- docs/paths-apollo-client.md - Plan for fetching Paths model data through a separate Apollo client
- docs/paths-cleanup.md - Plan for fixing bugs, wasted requests and dead code in the Paths integration, and what could move to kausal_common
- docs/accessibility-audit-bitv.md - Translated findings of the manual BITV accessibility audit, their causes in the code and the order to fix them

## Tech Stack

- **Framework:** Next.js 15 with App Router, React 19
- **Language:** TypeScript 5.8 (strict mode)
- **Styling:** Emotion (styled), MUI, Bootstrap 5, reactstrap
- **Data:** Apollo Client 3, GraphQL with code generation
- **i18n:** next-intl
- **Auth:** next-auth 5 (beta)
- **Testing:** Jest, @testing-library/react, Playwright (e2e)
- **Observability:** Sentry, OpenTelemetry, Pino logging

## Common Commands

```bash
# Development
pnpm dev                    # Start dev server (localhost:3000)
pnpm dev:inspect            # Dev with Node inspector

# Build & Production
pnpm build                  # Build for production
pnpm start                  # Start production server
pnpm clean                  # Remove .next build directory

# Code Quality
pnpm typecheck              # TypeScript type checking
pnpm lint                   # ESLint
pnpm prettier:fix           # Format code with Prettier

# Testing
pnpm test                   # Run Jest unit tests
cd e2e-tests && pnpm test   # Run Playwright e2e tests

# Code Generation
pnpm graphql-codegen        # Generate TypeScript types from GraphQL schema

# Storybook
pnpm storybook              # Start Storybook dev server
pnpm build-storybook        # Build static Storybook
```

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/                # API routes (auth, graphql proxy, health)
│   └── root/               # Main pages with [domain]/[lang]/[plan] routing
├── components/             # React components organized by feature
│   ├── actions/            # Action-related components
│   ├── indicators/         # Indicator display components
│   ├── contentblocks/      # Rich content block rendering
│   ├── paths/              # Custom path/narrative components
│   ├── dashboard/          # Dashboard cells and layouts
│   ├── graphs/             # Chart and visualization components
│   └── common/             # Shared/reusable components
├── common/                 # Shared utilities
│   ├── __generated__/      # GraphQL-generated types
│   └── hooks/              # Custom React hooks
├── context/                # React Context providers
├── queries/                # GraphQL query definitions
├── fragments/              # GraphQL fragments
├── utils/                  # Utility functions
└── styles/                 # Global and theme styles

kausal_common/              # Shared monorepo package (git submodule)
├── src/
│   ├── apollo/             # Apollo/GraphQL utilities
│   ├── auth/               # Authentication logic
│   ├── themes/             # Theme system
│   └── env/                # Environment variable management
└── configs/                # Shared ESLint, Prettier, TypeScript configs

e2e-tests/                  # Playwright end-to-end tests
locales/                    # Translation files (15+ languages)
```

## Path Aliases

```typescript
import { ... } from '@/components/...'      // → src/
import { ... } from '@common/...'           // → kausal_common/src/
import { ... } from '@/public/...'          // → public/
```

## Architecture Patterns

### Component Organization

- Feature-based folders under `src/components/`
- Client components use `'use client'` directive
- Server components for data fetching and static content

### GraphQL

- Queries defined in `src/queries/` with fragments in `src/fragments/`
- Types auto-generated via `pnpm graphql-codegen` into `src/common/__generated__/`
- Apollo Client configured in `kausal_common/src/apollo/`

### Routing

- Multi-tenant: Routes are `[domain]/[lang]/[plan]/...`
- Middleware resolves hostname → plan configuration
- Locale detection and redirects handled in middleware

### Styling

- Use `@emotion/styled` for component styling
- Theme context available via Kausal themes package
- Bootstrap utilities for layout/spacing

### Internationalization

- Translation files in `locales/{language}.json`
- Use `next-intl` hooks and components
- Fallback chain: locale → base language → English

## Environment Variables

Key environment variables (see `.env` for full list):

- `WATCH_BACKEND_URL` - GraphQL API backend URL
- `NEXTAUTH_URL`, `NEXTAUTH_SECRET` - Authentication config
- `SENTRY_DSN` - Error tracking
- `LOG_GRAPHQL_QUERIES=true` - Debug GraphQL queries
- `DEPLOYMENT_TYPE` - Environment identifier

## Testing

### Unit Tests

- Location: `**/tests/*.test.ts` or `**/__tests__/*.test.ts`
- Run: `pnpm test`
- Use @testing-library/react for component tests

### E2E Tests

- Location: `e2e-tests/tests/`
- Run: `cd e2e-tests && pnpm test`
- Uses Playwright with Chromium, Firefox, WebKit

## Git Submodule

The `kausal_common/` directory is a git submodule containing shared code. After cloning:

```bash
git submodule update --init --recursive
```

### Optional private extensions

`private/extensions` is a private submodule with `update = none`, so public and
recursive clones leave it empty. Check it out explicitly with
`git submodule update --init --checkout private/extensions`.

The app reaches it only through `@private-extensions/server`, a server-side
module that implements `WatchExtensions` from `src/extensions/types.ts`: extra
main menu items, pages under the plan root (served through the CMS catch-all
route, ahead of CMS pages) and extra translation messages. Without the
submodule the alias resolves to `src/extensions/fallback-server.ts`, which adds
nothing. Type checking, linting, Jest and GraphQL codegen include the module
whenever it is checked out; its operation types are generated into its own
`src/__generated__/`. Never import from `private/` in public code other than
through that alias, and never describe what the extensions contain in this
repository: it is public.

## Code Conventions

- **Components:** PascalCase (`Header.tsx`)
- **Hooks:** `use` prefix (`usePlan`, `useCookie`)
- **Utilities:** camelCase (`middleware.utils.ts`)
- **GraphQL files:** kebab-case (`get-plan.ts`)
- **Generated code:** Never edit files in `__generated__/` directories
- **Invalid data:** Never silently discard invalid input. When code tolerates invalid data by skipping all or part of it (e.g., dropping an invalid list item while still processing the rest of the list), report it to Sentry so we become aware of the problem. Use a fixed message so the events group into one issue, and pass the offending data as extra context:
  ```ts
  for (const item of items) {
    if (!isValid(item)) {
      Sentry.captureMessage('Skipping invalid item', { level: 'warning', extra: { item } });
      continue;
    }
    process(item);
  }
  ```

## Commits and Pull Requests

Do not mention customer names in commit messages or PR descriptions. This repo is public; describe the affected plan or tenant in generic terms instead (e.g. "a customer's plan", "one tenant").

## Common Tasks

### Adding a new component

1. Create in appropriate feature folder under `src/components/`
2. Use `'use client'` if component needs interactivity
3. Add Storybook story in `src/stories/` if applicable

### Adding a GraphQL query

1. Define query in `src/queries/`
2. Run `pnpm graphql-codegen` to generate types
3. Use generated hooks/types in components

### Adding translations

1. Add keys to `locales/en/common.json` first
2. Add translations to other language files
3. Use `useTranslations` hook in components

**Locale variant files** (e.g. `en-AU`, `en-GB`, `de-CH`, `sv-FI`, `es-US`) only override strings that differ from their base language. Do not add a key to a variant file if the translation would be identical to the base — omit it and let the fallback chain resolve it. If a variant file becomes empty after removing redundant keys, leave it as `{}`.

Known variants and their base languages:

- `en-AU`, `en-GB` → `en`
- `de-CH` → `de`
- `sv-FI` → `sv`
- `es-US` → `es`

## Debugging

- **GraphQL:** Set `LOG_GRAPHQL_QUERIES=true`
- **Node debugging:** `pnpm dev:inspect` then attach debugger
- **Apollo DevTools:** Install browser extension for cache inspection

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
