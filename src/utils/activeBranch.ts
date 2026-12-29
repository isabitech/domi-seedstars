// The branch the user is currently working in. Sent as X-Branch-Id on every request;
// the server checks that the user is allowed to use it.
const ACTIVE_BRANCH_KEYWORD = '_actbrnch';

export const getActiveBranch = (): string | null => sessionStorage.getItem(ACTIVE_BRANCH_KEYWORD);

export const clearActiveBranch = () => sessionStorage.removeItem(ACTIVE_BRANCH_KEYWORD);

/**
 * Switch branch without logging out. The page reloads so that no data from the
 * previous branch stays on screen, in a form or in the query cache.
 */
export const switchBranch = (branchId: string | null, path?: string) => {
  if (branchId) sessionStorage.setItem(ACTIVE_BRANCH_KEYWORD, branchId);
  else clearActiveBranch();
  window.location.assign(path || (branchId ? '/app/dashboard/branch' : '/app/dashboard'));
};
