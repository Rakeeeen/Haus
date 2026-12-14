import { useCallback, useRef, useState } from 'react';
import { PACKAGE_IDS, packageOf, type PackageId } from '@/domain/focus/packages';
import { oneOf, useStoredState } from '@/lib/useStoredState';

export interface FocusPlan {
  packageId: PackageId;
  taskId?: string;
}

/**
 * How the session on the timer is being run: its package (the last one picked is remembered on this device) and the task it is
 * on. `plan` is a ref too, for the timer's intervals and writers, and is current the moment `setPlan` is called.
 */
export function useFocusPlan() {
  const [storedId, storeId] = useStoredState<PackageId>('focus_package', 'free', oneOf(PACKAGE_IDS));
  const [taskId, setTaskId] = useState<string | undefined>(undefined);
  const plan = useRef<FocusPlan>({ packageId: storedId });

  const setPlan = useCallback((next: { packageId?: unknown; taskId?: string }) => {
    const packageId = packageOf(next.packageId).id;
    plan.current = next.taskId ? { packageId, taskId: next.taskId } : { packageId };
    storeId(packageId);
    setTaskId(next.taskId);
  }, [storeId]);

  return { plan, setPlan, pkg: packageOf(storedId), taskId };
}
