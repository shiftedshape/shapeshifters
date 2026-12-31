/** True on preview builds and in dev, false on the live site. Try-outs with a switch only show when this is true. */
const branch = process.env.CF_PAGES_BRANCH ?? process.env.BRANCH;
export const isPreview = import.meta.env.DEV || (branch !== undefined && branch !== 'main');
