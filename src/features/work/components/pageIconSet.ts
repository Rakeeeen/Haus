import { useEffect, useState } from 'react';
import type { IconRow } from '@/domain/work/pageIcons';

/**
 * The page icons (features/work/components/pageIcons.data.json, written by scripts/icons/page-icons.mjs), fetched once and only when something
 * draws one: they are too many to sit in the app's first download.
 */
export interface IconSet { groups: readonly string[]; icons: readonly IconRow[]; path: (name: string) => string | undefined }

let loaded: IconSet | null = null;
let loading: Promise<IconSet> | null = null;

function load(): Promise<IconSet> {
  loading ??= import('@/features/work/components/pageIcons.data.json').then((data) => {
    const icons = data.default.icons as unknown as IconRow[];
    const paths = new Map(icons.map(([name, , , path]) => [name, path]));
    loaded = { groups: data.default.groups, icons, path: (name) => paths.get(name) };
    return loaded;
  });
  // A failed fetch (offline) is tried again by the next one that asks.
  loading.catch(() => { loading = null; });
  return loading;
}

/** The set once it has arrived; null until then, or while `wanted` is false. */
export function useIconSet(wanted = true): IconSet | null {
  const [set, setSet] = useState(loaded);
  useEffect(() => {
    if (!wanted || set) return;
    let current = true;
    void load().then((next) => { if (current) setSet(next); }, () => {});
    return () => { current = false; };
  }, [wanted, set]);
  return set;
}
