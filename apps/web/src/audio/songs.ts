/** Tunes written for this game. Notes are steps of the scale (0 = home note, 7 or 5 = an octave up), '.' holds a rest. Two characters per eighth note. */
export type Voice = 'mallet' | 'pluck' | 'keys' | 'bell' | 'flute' | 'glass';
export interface Song { bpm: number; root: number; scale: number[]; chords: number[][]; lead: string[]; voice: Voice; pad: 'warm' | 'choir' | 'air'; bass: string; drums: string | null; swing?: number; echo: number }

const MAJOR = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9], YO = [0, 2, 5, 7, 9], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
/** Chords are written as half steps above the root. */
const I = [0, 4, 7, 11], ii = [2, 5, 9, 12], iii = [4, 7, 11, 14], IV = [5, 9, 12, 16], V = [7, 11, 14, 17], vi = [9, 12, 16, 19];

export const SONGS: Record<string, Song> = {
  menu: { bpm: 92, root: 60, scale: MAJOR, chords: [I, vi, IV, V, I, iii, IV, V], voice: 'keys', pad: 'warm', bass: 'x...x.x.', drums: 'k.h.s.h.', echo: 0.28,
    lead: ['4 . 2 4 6 . 5 4', '2 . . 1 2 . 4 .', '3 . 2 3 5 . 4 3', '4 . . . 1 2 3 .', '4 . 2 4 7 . 6 5', '6 . 4 . 2 . 4 .', '3 4 5 . 7 . 5 4', '4 . . 3 1 . . .'] },
  thailand: { bpm: 104, root: 62, scale: PENTA, chords: [[0, 4, 7], [0, 4, 7], [9, 12, 16], [7, 11, 14], [5, 9, 12], [0, 4, 7], [7, 11, 14], [0, 4, 7]], voice: 'mallet', pad: 'warm', bass: 'x..xx.x.', drums: 'k.hks.hh', swing: 0.1, echo: 0.2,
    lead: ['0 2 3 4 3 2 3 .', '5 4 3 4 2 . 0 .', '4 5 6 5 4 3 2 3', '3 . 2 . 1 2 3 .', '2 3 4 6 5 4 3 4', '5 . 4 3 2 3 0 .', '1 2 3 2 1 0 1 3', '2 . 0 . 0 . . .'] },
  japan: { bpm: 84, root: 57, scale: YO, chords: [[0, 7, 12], [5, 12, 17], [0, 7, 14], [7, 14, 19], [9, 16, 21], [5, 12, 17], [7, 14, 17], [0, 7, 12]], voice: 'pluck', pad: 'air', bass: 'x.....x.', drums: 'k...h.s.', echo: 0.42,
    lead: ['5 . 4 3 2 . . .', '3 . 4 . 5 7 . .', '6 . 5 4 3 . 2 .', '3 . . . . 0 2 3', '4 . 5 . 7 . 6 5', '4 . 3 . 2 . . .', '1 2 3 . 4 . 3 1', '0 . . . . . . .'] },
  global: { bpm: 112, root: 58, scale: MAJOR, chords: [I, I, vi, vi, ii, ii, V, V], voice: 'keys', pad: 'warm', bass: 'x.xx.xx.', drums: 'k.hhs.hk', swing: 0.16, echo: 0.18,
    lead: ['4 . 4 5 . 4 2 .', '. 1 2 . 4 . . .', '5 . 5 6 . 5 4 .', '. 2 4 . 2 . . .', '3 . 3 4 . 5 7 .', '. 6 5 . 3 . 1 .', '1 . 3 4 . 3 1 .', '3 . . 4 . 3 1 .'] },
  mystery: { bpm: 70, root: 56, scale: DORIAN, chords: [[0, 7, 10, 15], [5, 9, 12, 16], [0, 7, 10, 14], [-2, 5, 10, 14], [3, 7, 10, 14], [5, 9, 12, 15], [-2, 5, 9, 14], [0, 7, 12, 15]], voice: 'bell', pad: 'choir', bass: 'x.......', drums: null, echo: 0.5,
    lead: ['7 . . 4 . 6 . .', '5 . 3 . . . 1 .', '4 . . 6 . 8 . 7', '. . . 3 . 1 . .', '2 . 4 . 6 . 9 .', '8 . . 5 . . 3 .', '1 . 3 . 5 . 6 .', '4 . . . . . . .'] },
  space: { bpm: 76, root: 53, scale: LYDIAN, chords: [[0, 7, 11, 16], [0, 7, 11, 18], [2, 9, 14, 18], [2, 9, 14, 16], [-3, 4, 9, 16], [-3, 4, 11, 14], [-1, 6, 11, 14], [-5, 2, 7, 14]], voice: 'glass', pad: 'air', bass: 'x...x...', drums: 'k.......', echo: 0.55,
    lead: ['4 . 6 . 8 . . .', '. . 9 . 8 . 6 .', '5 . . . 7 . 8 .', '. . . . 3 . . .', '2 . 4 . 7 . . .', '9 . 8 . . . 4 .', '6 . . 5 . . 3 .', '1 . . . . . . .'] },
};
