import React from 'react';
import { Button } from '@/ui/Button';

/**
 * A phone card's one way on, across its foot, where every card has it. It does nothing of its own: the press goes to the
 * card under it, which opens its page.
 */
export const CardFoot: React.FC<{ label: string }> = ({ label }) => (
  <Button tone="outline" className="sm:!hidden w-full justify-center mt-4">{label}</Button>
);
