/** The task a focus session is on right now (running, paused or in overtime); none in a break or with nothing started. */
export function focusedTask({ mode, running, isOvertime, timeLeft, fullSeconds, taskId }: {
  mode: 'focus' | 'break';
  running: boolean;
  isOvertime: boolean;
  timeLeft: number;
  /** The session's whole length: less left than this means it has started. */
  fullSeconds: number;
  taskId: string | undefined;
}): string | undefined {
  return mode === 'focus' && (running || isOvertime || timeLeft < fullSeconds) ? taskId : undefined;
}
