import { useReducedMotion } from 'framer-motion';
import { useLight } from '@/lib/performanceMode';

/** Whether springs and entrances should be left out: the system asks for less motion, or the device is running light. */
export function useStill(): boolean {
  const reduced = useReducedMotion();
  const light = useLight();
  return !!reduced || light;
}
