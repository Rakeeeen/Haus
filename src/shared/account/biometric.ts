import { hasFaceId } from '@/domain/deviceName';

/** Whether this device knows him by his face: what is drawn and said then is Face ID, else a fingerprint (SPEC 3.9). */
export const faceIdHere = (): boolean => hasFaceId(navigator.userAgent, Math.max(window.screen.width, window.screen.height));

/** The words for the face where it is used, else those for the finger. */
export const byFace = (face: string, finger: string): string => (faceIdHere() ? face : finger);
