import type { Look } from '@lj/engine';
import { memo } from 'react';
import { CLOTH, HAIR, SKIN } from '../lib/look.ts';

const mix = (c: string, k: number) => `#${[1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('')}`;

/** A passport portrait drawn from the same choices as the figure on the board. */
export const Avatar = memo(function Avatar({ look: l, size = 48, ring, label, className = '' }: { look: Look; size?: number | string; ring?: string; label?: string; className?: string }) {
  const skin = SKIN[l.skin] ?? SKIN[0]!, hair = HAIR[l.hairColor] ?? HAIR[0]!, cloth = CLOTH[l.outfitColor] ?? CLOTH[0]!, robot = l.skin === 7, alien = l.skin === 8;
  const w = { a: 35, b: 29, c: 32 }[l.body], shade = mix(skin, -0.12), ink = '#22303c', torso = l.outfit === 5 || l.outfit === 6 ? '#f4f7fa' : cloth;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`shrink-0 rounded-[28%] ${className}`} style={ring ? { boxShadow: `0 0 0 3px ${ring}` } : undefined}>
      <rect width="100" height="100" fill={mix(cloth, 0.72)} />
      <circle cx="50" cy="60" r="44" fill={mix(cloth, 0.86)} />
      {l.hair === 3 && <path d="M23 44 Q18 86 30 90 L70 90 Q82 86 77 44 Z" fill={mix(hair, -0.18)} />}
      {l.hair === 2 && <path d="M22 42 Q17 72 29 76 L71 76 Q83 72 78 42 Z" fill={mix(hair, -0.18)} />}
      <path d={`M${50 - w} 101 Q${50 - w} 78 ${50 - w * 0.55} 76 L${50 + w * 0.55} 76 Q${50 + w} 78 ${50 + w} 101 Z`} fill={torso} />
      <rect x="42" y="66" width="16" height="15" rx="7" fill={shade} />
      {l.outfit === 0 && <path d="M40 76 Q50 86 60 76" fill={skin} />}
      {l.outfit === 1 && <><path d="M39 75 L50 88 L61 75 L58 101 L42 101 Z" fill="#fff" /><path d="M48 83 L52 83 L54 101 L46 101 Z" fill="#b32640" /></>}
      {l.outfit === 2 && <><path d="M34 77 Q50 94 66 77 L62 72 Q50 84 38 72 Z" fill={mix(cloth, -0.18)} /><path d="M44 86 v9 M56 86 v9" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></>}
      {l.outfit === 3 && <><path d="M41 76 Q50 90 59 76" fill={skin} /><circle cx="40" cy="90" r="2.6" fill="#fff" opacity=".7" /><circle cx="60" cy="93" r="2.6" fill="#fff" opacity=".7" /><circle cx="50" cy="97" r="2.6" fill="#fff" opacity=".7" /></>}
      {l.outfit === 4 && <><path d="M42 75 L50 101 L58 75 Z" fill="#fff" /><path d="M42 74 L34 82 L46 96 M58 74 L66 82 L54 96" stroke={mix(cloth, -0.25)} strokeWidth="3" fill="none" /></>}
      {l.outfit === 5 && <><path d="M42 75 L50 90 L58 75 Z" fill={cloth} /><path d="M42 75 L48 101 M58 75 L52 101" stroke="#c9d4dc" strokeWidth="2.4" /></>}
      {l.outfit === 6 && <><path d="M32 78 Q50 92 68 78" stroke="#aebccb" strokeWidth="6" fill="none" /><rect x="43" y="89" width="14" height="8" rx="3" fill={cloth} /></>}
      {l.extra === 3 && <><path d="M36 73 Q50 85 64 73 L65 80 Q50 92 35 80 Z" fill="#ffb52e" /><rect x="56" y="80" width="8" height="18" rx="3" fill="#f0a018" /></>}
      {alien ? <><path d="M24 52 L10 44 L25 62 Z" fill={shade} /><path d="M76 52 L90 44 L75 62 Z" fill={shade} /></> : <><circle cx="24" cy="51" r="6" fill={shade} /><circle cx="76" cy="51" r="6" fill={shade} /></>}
      <path d="M25 46 Q25 20 50 20 Q75 20 75 46 Q75 74 50 74 Q25 74 25 46 Z" fill={skin} />
      {!robot && <><ellipse cx="33" cy="58" rx="5" ry="3.2" fill="#f28b82" opacity=".55" /><ellipse cx="67" cy="58" rx="5" ry="3.2" fill="#f28b82" opacity=".55" /></>}
      {robot ? <><rect x="31" y="43" width="38" height="13" rx="6.5" fill="#24364a" /><circle cx="41" cy="49.5" r="4" fill="#4fe0ff" /><circle cx="59" cy="49.5" r="4" fill="#4fe0ff" /></>
        : alien ? <><ellipse cx="39" cy="49" rx="6.5" ry="9" fill={ink} transform="rotate(12 39 49)" /><ellipse cx="61" cy="49" rx="6.5" ry="9" fill={ink} transform="rotate(-12 61 49)" /><circle cx="41" cy="45" r="2" fill="#fff" /><circle cx="63" cy="45" r="2" fill="#fff" /></>
          : l.eyes === 1 ? <path d="M34 51 Q39.500 45 45 51 M55 51 Q60.500 45 66 51" stroke={ink} strokeWidth="3" strokeLinecap="round" fill="none" />
            : l.eyes === 2 ? <><circle cx="40" cy="50" r="6.400" fill="#fff" /><circle cx="60" cy="50" r="6.400" fill="#fff" /><circle cx="40.500" cy="50.500" r="3.800" fill={ink} /><circle cx="60.500" cy="50.500" r="3.800" fill={ink} /></>
              : <><ellipse cx="40" cy="50" rx="3.800" ry="5" fill={ink} /><ellipse cx="60" cy="50" rx="3.800" ry="5" fill={ink} /><circle cx="41.300" cy="48" r="1.300" fill="#fff" /><circle cx="61.300" cy="48" r="1.300" fill="#fff" /></>}
      {l.eyes === 3 && !robot && !alien && <path d="M34 42 L45 45 M66 42 L55 45" stroke={hair} strokeWidth="3" strokeLinecap="round" />}
      <path d={l.eyes === 3 ? 'M44 63 Q51 66 57 61' : 'M43 61.500 Q50 68 57 61.500'} stroke={mix(skin, -0.45)} strokeWidth="2.600" strokeLinecap="round" fill="none" />
      {l.hair === 0 && <path d="M23 46 Q20 15 50 14 Q80 15 77 46 Q74 33 66 31 Q50 37 34 31 Q26 33 23 46 Z" fill={hair} />}
      {l.hair === 1 && <path d="M23 47 Q18 14 48 13 Q82 10 78 46 Q74 38 71 31 Q56 36 42 27 Q36 35 29 35 Q25 40 23 47 Z" fill={hair} />}
      {l.hair === 2 && <path d="M22 60 Q17 14 50 13 Q83 14 78 60 Q74 52 73 37 Q50 41 27 37 Q26 52 22 60 Z" fill={hair} />}
      {l.hair === 3 && <path d="M22 60 Q15 14 50 13 Q85 14 78 60 Q76 44 68 32 Q58 30 50 22 Q40 34 29 35 Q25 46 22 60 Z" fill={hair} />}
      {l.hair === 4 && <><circle cx="50" cy="11" r="10" fill={mix(hair, -0.1)} /><path d="M23 47 Q20 16 50 16 Q80 16 77 47 Q73 32 50 29 Q27 32 23 47 Z" fill={hair} /></>}
      {l.hair === 5 && <g fill={hair}>{[[27, 37], [30, 25], [40, 17], [50, 14], [60, 17], [70, 25], [73, 37], [50, 24], [38, 28], [62, 28]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="10" />)}</g>}
      {l.hair === 6 && robot && <><path d="M50 20 V10" stroke="#8494a8" strokeWidth="3" /><circle cx="50" cy="8" r="4" fill="#ff5d73" /></>}
      {l.hair === 6 && alien && <><path d="M40 22 L34 9 M60 22 L66 9" stroke={shade} strokeWidth="3" strokeLinecap="round" /><circle cx="34" cy="8" r="4.500" fill="#ffe28a" /><circle cx="66" cy="8" r="4.500" fill="#ffe28a" /></>}
      {l.extra === 1 && <g stroke={ink} strokeWidth="2.400" fill="#ffffff44"><circle cx="40" cy="50" r="8.500" /><circle cx="60" cy="50" r="8.500" /><path d="M48.500 49 h3" /></g>}
      {l.extra === 2 && <><path d="M22 36 Q22 10 50 10 Q78 10 78 36 Z" fill={mix(cloth, -0.12)} /><path d="M20 35 Q50 26 84 37 Q86 42 80 41 Q50 33 21 40 Z" fill={mix(cloth, -0.32)} /></>}
    </svg>
  );
});
