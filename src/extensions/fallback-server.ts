import type { WatchExtensions } from './types';

/** Used in place of `private/extensions` when the submodule is not checked out. */
const extensions: WatchExtensions = {
  getNavItems: () => Promise.resolve([]),
  getPage: () => Promise.resolve(null),
  getMessages: () => Promise.resolve({}),
};

export default extensions;
