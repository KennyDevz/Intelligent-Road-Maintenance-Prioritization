// A small hash router: x_2312002_irmp_portal.do#/issues/<sys_id>
// The page is one UI page, so the part after # picks the screen and survives a reload.
import { useSyncExternalStore } from 'react';

function subscribe(onChange) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const currentPath = () => window.location.hash.replace(/^#/, '') || '/';

export function usePath() {
  return useSyncExternalStore(subscribe, currentPath);
}

export function navigate(path) {
  window.location.hash = path;
}

// Find the route whose pattern matches the path; ':name' segments become params.
export function matchRoute(routes, path) {
  const parts = path.split('/').filter(Boolean);
  for (const route of routes) {
    const pattern = route.path.split('/').filter(Boolean);
    if (pattern.length !== parts.length) continue;
    const params = {};
    const ok = pattern.every((seg, i) => {
      if (seg.startsWith(':')) {
        params[seg.slice(1)] = decodeURIComponent(parts[i]);
        return true;
      }
      return seg === parts[i];
    });
    if (ok) return { route, params };
  }
  return null;
}
