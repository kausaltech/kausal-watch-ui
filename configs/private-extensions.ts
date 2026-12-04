import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The optional private extensions submodule (see src/extensions/types.ts).
 * It has `update = none` in .gitmodules, so public clones leave it empty and
 * the build uses src/extensions/fallback-server.ts in its place.
 */
export const PRIVATE_EXTENSIONS_DIR = 'private/extensions';

export function hasPrivateExtensions(projectRoot: string): boolean {
  return existsSync(join(projectRoot, PRIVATE_EXTENSIONS_DIR, 'package.json'));
}

/** Entry module of `@private-extensions/server`, relative to the project root. */
export function getExtensionsServerEntry(projectRoot: string): string {
  return hasPrivateExtensions(projectRoot)
    ? `./${PRIVATE_EXTENSIONS_DIR}/src/server/index.ts`
    : './src/extensions/fallback-server.ts';
}
