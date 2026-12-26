import { describe, expect, it } from 'vitest';
import { readInBody } from '@/domain/health/inbody';

const SHEET = `InBody270   ID  Test Date / Time 2026. 05. 14  18:20
Body Composition Analysis
Weight (kg)  55 70 85 100 115 130 145  91.4
SMM Skeletal Muscle Mass (kg) 70 80 90 100 110
37,2
PBF Percent Body Fat (%) 0.0 5.0 10.0 24.6
BMI Body Mass Index (kg/m2) 29.8
Visceral Fat Level  Low 10 High  Level 9`;

describe('an InBody sheet', () => {
  it('gives its figures, whole numbers of scales left aside', () => {
    expect(readInBody(SHEET)).toEqual({ date: '2026-05-14', kg: 91.4, muscleKg: 37.2, fatPercent: 24.6, bmi: 29.8, visceral: 9 });
  });

  it('gives nothing for words it does not know', () => {
    expect(readInBody('a receipt\ntotal 45.5')).toEqual({});
  });

  it('reads a sheet whose names it cannot, by the figures agreeing with each other and his height', () => {
    // As sparse recognition gives a pharmacy machine's report: each figure on its own, the names garbled. Made-up person.
    const sparse = 'ud\n~49.0 51.0\n56.0\n80.0\n24.0\n=24.7\n~80.0\n30.0\n31.0 I\n<10\ndt |\n9.0 I\n19.9-27.0';
    expect(readInBody(sparse, { heightCm: 180 })).toEqual({ kg: 80, bmi: 24.7, fatPercent: 30, muscleKg: 31, visceral: 9 });
  });

  it('still reads it when his saved height is rounded away from the one printed', () => {
    const printed = '179.2\n~49.0 51.0\n56.0\n80.0\n24.0\n=24.9\n~80.0\n30.0\n31.0 I';
    expect(readInBody(printed, { heightCm: 180, kg: 82 })).toMatchObject({ kg: 80, bmi: 24.9, fatPercent: 30 });
    expect(readInBody(printed.replace('179.2\n', ''), { heightCm: 181 })).toMatchObject({ kg: 80, bmi: 24.9 });
  });

  it('takes day and month from a date in Arabic digits, and the latest year that is not ahead', () => {
    const now = new Date(2026, 5, 1, 12);
    // Persian digits, the first dash read as a zero, the year's last figure wrong: as recognition gives it.
    expect(readInBody('وقت القیاس :۱۵۰۰۵-۲۰۲۱ ۱۸:۲۵', {}, now).date).toBe('2026-05-15');
    expect(readInBody('وقت القياس ٢٠-٠٩-٢٠٢٦', {}, now).date).toBe('2025-09-20');
    expect(readInBody('total 1505-2021', {}, now).date).toBeUndefined();
  });
});
