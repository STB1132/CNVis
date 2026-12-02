const STORAGE_KEY = 'cnv-explorer-workspace';

export function loadLocalWorkspace() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return { variants: [], tracks: [] };
  }

  const workspace = JSON.parse(saved);
  if (!Array.isArray(workspace.variants) || !Array.isArray(workspace.tracks)) {
    throw new Error('Saved workspace data is not in the expected format.');
  }

  return workspace;
}

export function saveLocalWorkspace(workspace) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
}
