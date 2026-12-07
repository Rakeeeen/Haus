import type { FamilyId, Tool } from '@/domain/drill/types';

/** A small made-up library for the tests: `n` tools a group, named `<family>-<i>`. */
export function testLibrary(families: readonly FamilyId[], n: number): Tool[][] {
  return families.map((family) => Array.from({ length: n }, (_, i): Tool => ({
    id: `${family}-${i}`,
    family,
    name: `${family} ${i}`,
    idea: 'idea',
    explain: 'explain',
    cases: [{ field: 'a', story: 'a' }, { field: 'b', story: 'b' }],
    points: ['p1', 'p2'],
    apply: ['life 0', 'life 1', 'life 2'],
    review: [{ text: 'r0', why: 'w0' }, { text: 'r1', why: 'w1' }],
  })));
}
