import { describe, expect, it } from 'vitest';
import { chipArt } from './chipArt';
import { CLAYS, chipHolders, chipOf, initialsOf, registerRoster, registerSeats, setChip } from './playerChips';

const colour = (id: string) => chipOf(id).clay.name;
const joined = (id: string, day: number) => ({ id, name: id, created_at: `2026-01-${String(day).padStart(2, '0')}` });

describe('chip colours', () => {
  it('are dealt in the order Players joined, whatever order they load in', () => {
    registerRoster([joined('r-c', 3), joined('r-a', 1), joined('r-b', 2)]);
    expect(['r-a', 'r-b', 'r-c'].map(colour)).toEqual(['ruby-rose-gold', 'sapphire-gold', 'emerald-gold']);
  });

  it('do not change when somebody new joins', () => {
    registerRoster([joined('n-a', 1), joined('n-b', 2)]);
    registerRoster([joined('n-new', 9), joined('n-a', 1), joined('n-b', 2)]);
    expect(['n-a', 'n-b', 'n-new'].map(colour)).toEqual(['ruby-rose-gold', 'sapphire-gold', 'emerald-gold']);
  });

  it('are all different for the first eighteen Players', () => {
    const full = Array.from({ length: 18 }, (_, i) => joined(`t-${i}`, i + 1));
    registerRoster(full);
    expect(new Set(full.map((p) => colour(p.id))).size).toBe(18);
  });

  it('stay put in a One-off game when somebody leaves, and a freed colour is reused', () => {
    const [a, b, c] = ['o-a', 'o-b', 'o-c'].map((id) => ({ id, name: id }));
    registerSeats([a, b, c]);
    registerSeats([a, c]);
    expect(colour('o-c')).toBe('emerald-gold');
    registerSeats([a, c, { id: 'o-d', name: 'o-d' }]);
    expect(colour('o-d')).toBe('sapphire-gold');
  });

  it('follow a Player\'s pick, without moving anyone else', () => {
    registerRoster([joined('p-a', 1), { ...joined('p-b', 2), chip: 'ruby-rose-gold' }, joined('p-c', 3)]);
    expect(['p-a', 'p-b', 'p-c'].map(colour)).toEqual(['ruby-rose-gold', 'ruby-rose-gold', 'emerald-gold']);
  });

  it('are dealt as usual when the picked chip is one this version does not know', () => {
    registerRoster([{ ...joined('u-a', 1), chip: 'moonstone' }, joined('u-b', 2)]);
    expect(['u-a', 'u-b'].map(colour)).toEqual(['ruby-rose-gold', 'sapphire-gold']);
  });

  it('list who else has each one, within the same Homegame only', () => {
    registerRoster([{ ...joined('h-a', 1), homegame_id: 'g1' }, { ...joined('h-b', 2), homegame_id: 'g1' }]);
    registerRoster([{ ...joined('h-z', 1), homegame_id: 'g2' }]);
    expect([...chipHolders('h-a')]).toEqual([['sapphire-gold', ['h-b']]]);
    setChip('h-b', 'peridot-lime');
    expect([...chipHolders('h-a')]).toEqual([['peridot-lime', ['h-b']]]);
  });

  it('each have artwork in both sizes', () => {
    for (const { name } of CLAYS) {
      expect(chipArt(name, 36)).toContain(`${name}-112`);
      expect(chipArt(name, 84)).toContain(`${name}-384`);
    }
  });
});

describe('initialsOf', () => {
  it.each([['Maya', 'MA'], ['Alex', 'AL'], ['tom reed', 'TR'], ['Ann Marie Lee', 'AL'], ['J', 'J'], ['  ', '?'], ['👑 Sam', '👑S']])('%s is %s', (name, initials) => {
    expect(initialsOf(name)).toBe(initials);
  });
});
