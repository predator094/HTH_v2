/**
 * The valley backdrop: sky, sun/moon, clouds, birds, hills, trees, plus the
 * drifting leaves / fireflies layer. Purely decorative and theme-driven via the
 * CSS variables in globals.css.
 */
const S = (o: Record<string, unknown>) => o as React.CSSProperties

const STARS = [
  { cx: 210, cy: 120, r: 2.4, d: '3.4s', dd: '0s' }, { cx: 380, cy: 80, r: 1.8, d: '4.2s', dd: '.6s' },
  { cx: 560, cy: 150, r: 2, d: '3.8s', dd: '1.1s' }, { cx: 740, cy: 70, r: 1.6, d: '4.6s', dd: '.3s' },
  { cx: 900, cy: 130, r: 2.2, d: '3.2s', dd: '1.6s' }, { cx: 1040, cy: 60, r: 1.7, d: '4.0s', dd: '.9s' },
  { cx: 320, cy: 220, r: 1.6, d: '3.6s', dd: '2.1s' }, { cx: 660, cy: 240, r: 1.8, d: '4.4s', dd: '1.4s' },
  { cx: 1330, cy: 330, r: 2, d: '3.9s', dd: '.5s' }, { cx: 1080, cy: 250, r: 1.6, d: '4.1s', dd: '1.9s' },
]
const LEAVES = [
  { l: '8%', w: '13px', d: '0s', clr: 'rgba(122,139,90,.5)', dur: '15s' },
  { l: '24%', w: '10px', d: '4s', clr: 'rgba(217,143,84,.5)', dur: '19s' },
  { l: '62%', w: '12px', d: '8s', clr: 'rgba(202,168,106,.55)', dur: '17s' },
  { l: '82%', w: '9px', d: '11s', clr: 'rgba(122,139,90,.45)', dur: '21s' },
  { l: '44%', w: '11px', d: '15s', clr: 'rgba(217,143,84,.4)', dur: '23s' },
]
const FLIES = [
  { l: '16%', t: '62%', d: '.4s' }, { l: '70%', t: '40%', d: '1.8s' }, { l: '88%', t: '70%', d: '3.2s' },
  { l: '34%', t: '30%', d: '2.5s' }, { l: '52%', t: '56%', d: '4.1s' }, { l: '9%', t: '46%', d: '5.3s' },
  { l: '26%', t: '74%', d: '2.0s' }, { l: '60%', t: '18%', d: '6.0s' },
]
const fade = { transition: 'opacity .6s ease' }

export default function Scenery() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden max-sm:fixed">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="h2hSun" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--sun)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            <filter id="h2h-sglow" x="-180%" y="-180%" width="460%" height="460%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <circle cx="1180" cy="180" r="300" fill="url(#h2hSun)" />
          <circle cx="1196" cy="168" r="58" fill="var(--sundisc)" style={S({ opacity: 'calc(var(--t-day) + var(--t-dusk))', transition: 'opacity .6s ease,fill .6s ease' })} />
          <g style={S({ opacity: 'var(--t-night)', ...fade })}>
            <circle cx="1196" cy="168" r="60" fill="#e9edfb" />
            <circle cx="1174" cy="154" r="10" fill="#d6ddf1" />
            <circle cx="1216" cy="182" r="7.5" fill="#d6ddf1" />
            <circle cx="1202" cy="150" r="5.5" fill="#d6ddf1" />
          </g>
          <g style={S({ opacity: 'var(--t-night)', ...fade })}>
            {STARS.map((s, i) => (
              <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill="#fbf7ea" style={{ animation: `h2h-twinkle ${s.d} ease-in-out infinite`, animationDelay: s.dd }} />
            ))}
          </g>
          <g style={S({ opacity: 'calc(var(--t-day) + var(--t-dusk)*.9)', ...fade })}>
            <g style={{ animation: 'h2h-drift 70s ease-in-out infinite' }}>
              <ellipse cx="300" cy="150" rx="78" ry="30" fill="#fffaf0" opacity=".9" />
              <ellipse cx="360" cy="138" rx="58" ry="32" fill="#fffaf0" opacity=".9" />
              <ellipse cx="252" cy="160" rx="48" ry="24" fill="#fff6e6" opacity=".85" />
            </g>
            <g style={{ animation: 'h2h-drift 95s ease-in-out infinite', animationDelay: '-40s' }}>
              <ellipse cx="820" cy="108" rx="68" ry="25" fill="#fffaf0" opacity=".82" />
              <ellipse cx="876" cy="98" rx="50" ry="27" fill="#fffaf0" opacity=".82" />
            </g>
            <g style={{ animation: 'h2h-drift 82s ease-in-out infinite', animationDelay: '-20s' }}>
              <ellipse cx="1130" cy="320" rx="60" ry="22" fill="#fff6e6" opacity=".68" />
              <ellipse cx="1178" cy="312" rx="44" ry="23" fill="#fff6e6" opacity=".68" />
            </g>
          </g>
          <g className="h2h-ambient" style={S({ opacity: 'var(--t-day)', ...fade })}>
            <g style={{ animation: 'h2h-birds 46s linear infinite' }}>
              <path d="M0,0 Q9,-9 18,0 Q27,-9 36,0" fill="none" stroke="#7c6f59" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M44,26 Q52,17 60,26 Q68,17 76,26" fill="none" stroke="#8a7d66" strokeWidth="2" strokeLinecap="round" />
              <path d="M92,8 Q99,0 106,8 Q113,0 120,8" fill="none" stroke="#7c6f59" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          </g>
          <polygon points="0,520 200,400 360,492 520,392 700,500 860,408 1040,500 1240,418 1440,498 1440,900 0,900" fill="var(--mtn)" opacity="0.62" style={{ transition: 'fill .6s ease' }} />
          <polygon points="0,560 240,470 480,545 760,455 1040,545 1280,480 1440,540 1440,900 0,900" fill="var(--hill1)" opacity="0.85" />
          <polygon points="0,690 280,615 540,680 840,605 1110,675 1330,625 1440,665 1440,900 0,900" fill="var(--hill2)" opacity="0.92" />
          {['556,470 576,470 566,446', '612,484 634,484 623,456', '980,492 1000,492 990,464', '1310,476 1330,476 1320,450', '430,548 452,548 441,520'].map((p, i) => (
            <polygon key={i} points={p} fill="var(--tree2)" opacity="0.8" />
          ))}
          <g><rect x="172" y="735" width="14" height="48" fill="var(--tree2)" /><polygon points="116,762 244,762 180,688" fill="var(--tree)" /><polygon points="180,688 244,762 180,762" fill="var(--tree2)" /><polygon points="130,712 230,712 180,648" fill="var(--tree)" /><polygon points="180,648 230,712 180,712" fill="var(--tree2)" /><polygon points="144,668 216,668 180,612" fill="var(--tree)" /><polygon points="180,612 216,668 180,668" fill="var(--tree2)" /></g>
          <g><rect x="312" y="760" width="11" height="40" fill="var(--tree2)" /><polygon points="270,782 366,782 318,724" fill="var(--tree)" /><polygon points="318,724 366,782 318,782" fill="var(--tree2)" /><polygon points="282,740 354,740 318,692" fill="var(--tree)" /><polygon points="318,692 354,740 318,740" fill="var(--tree2)" /></g>
          <g><rect x="1262" y="748" width="13" height="44" fill="var(--tree2)" /><polygon points="1206,772 1330,772 1268,700" fill="var(--tree)" /><polygon points="1268,700 1330,772 1268,772" fill="var(--tree2)" /><polygon points="1220,724 1316,724 1268,662" fill="var(--tree)" /><polygon points="1268,662 1316,724 1268,724" fill="var(--tree2)" /><polygon points="1232,680 1304,680 1268,628" fill="var(--tree)" /><polygon points="1268,628 1304,680 1268,680" fill="var(--tree2)" /></g>
          <g><rect x="1112" y="772" width="10" height="36" fill="var(--tree2)" /><polygon points="1074,792 1160,792 1117,740" fill="var(--tree)" /><polygon points="1117,740 1160,792 1117,792" fill="var(--tree2)" /></g>
          <polygon points="0,808 300,748 600,806 900,756 1200,804 1440,766 1440,900 0,900" fill="var(--hill3)" />
          <ellipse cx="120" cy="912" rx="180" ry="120" fill="var(--foliage)" opacity="0.9" />
          <ellipse cx="430" cy="932" rx="220" ry="120" fill="var(--foliage)" opacity="0.8" />
          <ellipse cx="900" cy="932" rx="240" ry="120" fill="var(--foliage)" opacity="0.82" />
          <ellipse cx="1320" cy="914" rx="210" ry="120" fill="var(--foliage)" opacity="0.9" />
          <polygon points="250,860 258,800 266,860" fill="var(--tree)" />
          <polygon points="268,862 276,812 284,862" fill="var(--tree2)" />
          <polygon points="690,868 698,808 706,868" fill="var(--tree)" />
          <polygon points="1040,866 1048,810 1056,866" fill="var(--tree2)" />
          <polygon points="1180,870 1188,818 1196,870" fill="var(--tree)" />
        </svg>
      </div>

      {/* drifting leaves, fireflies, light shafts — hidden entirely under reduced motion */}
      <div aria-hidden="true" className="h2h-ambient pointer-events-none absolute inset-0 z-[1] overflow-hidden">
        {LEAVES.map((lf, i) => (
          <div key={i} className="absolute top-0" style={{ left: lf.l, width: lf.w, height: lf.w, borderRadius: '60% 30% 60% 30%', background: lf.clr, animation: `h2h-leaf ${lf.dur} linear infinite`, animationDelay: lf.d }} />
        ))}
        {FLIES.map((f, i) => (
          <div key={i} className="absolute h-1.5 w-1.5 rounded-full" style={{ left: f.l, top: f.t, background: '#e9c877', boxShadow: '0 0 10px 3px rgba(233,200,119,.7)', animation: `h2h-fly ${6 + i * 0.3}s ease-in-out infinite`, animationDelay: f.d }} />
        ))}
        <div className="absolute" style={{ right: '12%', top: '-12%', width: '150px', height: '120vh', background: 'linear-gradient(to bottom,rgba(247,224,170,.16),rgba(247,224,170,0))', transform: 'rotate(16deg)', transformOrigin: 'top center', filter: 'blur(3px)' }} />
        <div className="absolute" style={{ right: '30%', top: '-14%', width: '90px', height: '120vh', background: 'linear-gradient(to bottom,rgba(247,224,170,.12),rgba(247,224,170,0))', transform: 'rotate(13deg)', transformOrigin: 'top center', filter: 'blur(3px)' }} />
      </div>
    </>
  )
}
