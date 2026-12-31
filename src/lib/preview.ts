/** True on previews and in development, never on the live site. */
const branch = process.env.CF_PAGES_BRANCH ?? process.env.BRANCH;
export const comparing = import.meta.env.DEV || (branch !== undefined && branch !== 'main');
