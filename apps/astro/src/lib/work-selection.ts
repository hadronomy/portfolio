const key = 'work-project';

export function savedProject() {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function rememberProject(id: string) {
  try {
    sessionStorage.setItem(key, id);
  } catch {
    // Browsing still works when storage is disabled.
  }
}
