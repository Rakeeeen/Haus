import React from 'react';
import { hasFaceId } from '@/domain/deviceName';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { FACEID_ICON, FINGERPRINT_ICON } from '@/ui/sketchIcons.data';

/** The drawing of how this device knows him (SPEC 3.9): a face on an iPhone with Face ID, else a fingerprint. */
export const BiometricMark: React.FC<{ asking: boolean }> = ({ asking }) => {
  const face = hasFaceId(navigator.userAgent, Math.max(window.screen.width, window.screen.height));
  return <SketchSvg size={52}><Boil frames={(face ? FACEID_ICON : FINGERPRINT_ICON).frames} paused={!asking} /></SketchSvg>;
};
