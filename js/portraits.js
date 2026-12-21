const NAMES = ['hana', 'doyun', 'mira', 'echo'];

export const PORTRAIT_FILES = NAMES.map((n) => `img/crew/${n}.png`);

export function portrait(p, cls = '') {
  return `<img class="portrait ${cls}" src="img/crew/${p}.png" alt="" width="456" height="570" decoding="async">`;
}
