import type { FamilyId, MissReason, StepId } from '@/domain/drill/types';

/** What each step of the session is called on screen, and the one line under it. */
export const STEP_COPY: Record<StepId, { name: string; line: string }> = {
  settle: { name: 'قرار رجع', line: 'توقعات كتبتها قبل كده وجه ميعادها.' },
  weekly: { name: 'نظرة الأسبوع', line: 'توقعاتك كانت دقيقة قد إيه؟' },
  learn: { name: 'أداة النهارده', line: 'حالتين من عالمين مختلفين. إيه اللي بيجمعهم؟' },
  apply: { name: 'طبّقها على حياتك', line: 'الأداة مالهاش لازمة لو فضلت على الشاشة.' },
  review: { name: 'مراجعة', line: 'أداة قديمة في موقف جديد.' },
  forecast: { name: 'توقع جديد', line: 'حاجة هتتعرف قريب، وانت متأكد منها قد إيه.' },
};

export const FAMILY_NAME: Record<FamilyId, string> = {
  problem: 'فهم المشكلة',
  systems: 'الأسباب والأنظمة',
  decisions: 'القرار والاحتمالات',
  traps: 'فخاخ التفكير',
  ideas: 'الأفكار والإبداع',
  opportunity: 'الفرص والناس',
};

export const MISS_COPY: Record<MissReason, string> = {
  base: 'ماحسبتش الحاجات اللي زيها بتحصل كام مرة',
  info: 'كانت ناقصاني معلومة',
  overconfident: 'كنت واثق زيادة',
  luck: 'حظ، القرار كان معقول',
};

/** When a forecast may be decided, besides its task's own day. */
export const DUE_CHOICES: ReadonlyArray<{ days: number; label: string }> = [
  { days: 1, label: 'بكرة' },
  { days: 3, label: 'بعد 3 أيام' },
  { days: 7, label: 'بعد أسبوع' },
  { days: 14, label: 'بعد أسبوعين' },
  { days: 30, label: 'بعد شهر' },
];
