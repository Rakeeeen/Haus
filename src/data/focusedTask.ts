import { createContext, useContext } from 'react';

/**
 * The task the focus is on, apart from the timer's own context: that one changes every second, and a list of tasks must
 * only be drawn again when the task does (data/usePomodoro provides both).
 */
export const FocusedTaskContext = createContext<string | undefined>(undefined);

export const useFocusedTaskId = (): string | undefined => useContext(FocusedTaskContext);
