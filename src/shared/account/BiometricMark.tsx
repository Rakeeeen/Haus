import React from 'react';
import { faceIdHere } from '@/shared/account/biometric';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { FACEID_ICON, FINGERPRINT_ICON } from '@/ui/sketchIcons.data';

/** The drawing of how this device knows him (SPEC 3.9): a face on an iPhone with Face ID, else a fingerprint. */
export const BiometricMark: React.FC<{ asking: boolean }> = ({ asking }) => {
  return <SketchSvg size={52}><Boil frames={(faceIdHere() ? FACEID_ICON : FINGERPRINT_ICON).frames} paused={!asking} /></SketchSvg>;
};
