export const ADVENTURE_LEVELS = [
  '天',
  '地',
  '人',
  '你',
  '我',
  '他',
  '学',
  '写',
  '字',
  '山',
  '水',
  '火',
];

export const ADVENTURE_PASS_SCORE = 60;

export function getAdventureLevelChar(index: number): string {
  return ADVENTURE_LEVELS[index] || '';
}
