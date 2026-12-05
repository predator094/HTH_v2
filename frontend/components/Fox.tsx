'use client'

/**
 * Myobu the fox, cut from paper: the animated SVG, its mood caption and the
 * "Pet Myobu" button. On wide screens it is drawn in the scenery's 1600×900
 * coordinates so it sits on the mossy rock in Scenery; on small screens it gets
 * its own frame with a copy of the rock. Animations are driven imperatively
 * through refs for performance; mood state lives in useMascot().
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { SCENE_FIT, SCENE_VIEWBOX } from './Scenery'

export type Mascot =
  | 'idle' | 'ready' | 'carrying' | 'success' | 'arrived' | 'sleepy' | 'eating'
  | 'stretch' | 'lookaround' | 'questioning' | 'wrong' | 'handoff' | 'sad'

const CAPTIONS: Record<Mascot, string> = {
  idle: 'Myobu watches you · give it a pet', ready: 'Myobu perks up — ready!',
  carrying: 'Myobu is running it over', success: 'Delivered with a little hop',
  arrived: 'Myobu arrived, guarding the bundle', questioning: 'Myobu tilts its head…',
  wrong: 'a gentle no', handoff: 'handing it over',
  sad: "Myobu searches, but it's gone", sleepy: 'Myobu dozes off… zzz',
  eating: 'Myobu found a little berry', stretch: 'Myobu has a big stretch',
  lookaround: 'Myobu looks around the valley',
}

// ── mood state + idle behaviour ──────────────────────────────────────────────
export function useMascot(idleAllowed: boolean) {
  const [mascot, setMascot] = useState<Mascot>('idle')
  const mascotRef  = useRef<Mascot>('idle')
  const allowedRef = useRef(idleAllowed)
  const timers     = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => { mascotRef.current = mascot }, [mascot])
  useEffect(() => { allowedRef.current = idleAllowed }, [idleAllowed])

  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)) }

  /** Show a mood, then fall back to idle after `ms` if nothing else changed it. */
  const flash = useCallback((m: Mascot, ms: number) => {
    setMascot(m)
    later(() => { if (mascotRef.current === m) setMascot('idle') }, ms)
  }, [])

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const tick = () => {
      t = setTimeout(() => {
        if (mascotRef.current === 'idle' && !document.hidden && allowedRef.current) {
          const opts: Mascot[] = ['sleepy', 'eating', 'stretch', 'lookaround', 'lookaround']
          const pick = opts[Math.floor(Math.random() * opts.length)]
          const dur: Partial<Record<Mascot, number>> = { sleepy: 5000, eating: 4200, stretch: 2600, lookaround: 3000 }
          flash(pick, dur[pick] ?? 3000)
        }
        tick()
      }, 7000 + Math.random() * 8000)
    }
    tick()
    const pending = timers.current
    return () => { clearTimeout(t); pending.forEach(clearTimeout) }
  }, [flash])

  return { mascot, setMascot, flash, mascotRef }
}

// ── DOM animation helpers (bypass React for perf) ───────────────────────────
type El = SVGGElement | null
const sa = (el: El, a: string) => { if (el) el.style.animation = a || 'none' }
const st = (el: El, t: string) => { if (el) el.style.transform = t || 'none' }
const so = (el: El, o: number) => { if (el) el.style.opacity = String(o) }
const fb = { transformBox: 'fill-box' } as React.CSSProperties
/** paper-cut drop shadow on each piece of the fox */
const PAPER = 'url(#fox-paper)'

/** ≥640px the fox shares the scene's full-window coordinates; below that it gets its own little frame. */
function useWide() {
  const [wide, setWide] = useState(true)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)')
    const on = () => setWide(mq.matches)
    on(); mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return wide
}

export default function Fox({ mascot, setMascot, spirit = false }: {
  mascot: Mascot; setMascot: (m: Mascot) => void; spirit?: boolean
}) {
  const floatR = useRef<SVGGElement>(null), stateR = useRef<SVGGElement>(null), tailR = useRef<SVGGElement>(null)
  const bodyR = useRef<SVGGElement>(null), headR = useRef<SVGGElement>(null), earLR = useRef<SVGGElement>(null)
  const earRR = useRef<SVGGElement>(null), eyesR = useRef<SVGGElement>(null), orbWrapR = useRef<SVGGElement>(null)
  const orbR = useRef<SVGGElement>(null), sparkleR = useRef<SVGGElement>(null), zzzR = useRef<SVGGElement>(null)
  const foodR = useRef<SVGGElement>(null), glowEyesR = useRef<SVGGElement>(null), glowTailR = useRef<SVGGElement>(null)
  const glowBodyR = useRef<SVGGElement>(null), glowPartsR = useRef<SVGGElement>(null), fireR = useRef<SVGGElement>(null)
  const gazeR = useRef<SVGGElement>(null)

  const mascotRef = useRef(mascot)
  const ptr = useRef({ x: 0, y: 0, has: false })
  const calm = useRef(true)
  const headBase = useRef('none')
  const raf = useRef<number | null>(null)
  const petT = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wide = useWide()

  const apply = useCallback((s: Mascot) => {
    const earsF = () => {
      sa(earLR.current, 'none'); st(earLR.current, 'rotate(-9deg) translateY(-1px)')
      sa(earRR.current, 'none'); st(earRR.current, 'rotate(9deg) translateY(-1px)')
    }
    const showOrb = () => { so(orbWrapR.current, 1); sa(orbR.current, 'h2h-orbfloat 2.4s ease-in-out infinite') }

    calm.current = s === 'idle' || s === 'ready' || s === 'arrived'
    headBase.current = 'none'
    sa(floatR.current, 'h2h-floatsoft 5s ease-in-out infinite')
    sa(eyesR.current, 'h2h-blink 5.5s ease-in-out infinite')
    sa(earLR.current, 'h2h-ear 6s ease-in-out infinite'); st(earLR.current, 'none')
    sa(earRR.current, 'h2h-ear 6.7s ease-in-out infinite'); st(earRR.current, 'none')
    sa(bodyR.current, 'h2h-breathe 4.2s ease-in-out infinite')
    sa(tailR.current, 'h2h-tail 3.4s ease-in-out infinite')
    sa(headR.current, 'none'); st(headR.current, 'none')
    sa(stateR.current, 'none'); st(stateR.current, 'none')
    sa(orbR.current, 'none')
    so(orbWrapR.current, 0); so(sparkleR.current, 0); so(zzzR.current, 0); so(foodR.current, 0)
    st(eyesR.current, 'none')

    switch (s) {
      case 'ready':
        earsF(); headBase.current = 'translateY(-3px)'; st(headR.current, 'translateY(-3px)')
        sa(tailR.current, 'h2h-tailfast 1.3s ease-in-out infinite'); break
      case 'carrying':
        earsF(); sa(stateR.current, 'h2h-trot .5s ease-in-out infinite')
        sa(bodyR.current, 'h2h-breathe 1.1s ease-in-out infinite')
        sa(tailR.current, 'h2h-tailfast .55s ease-in-out infinite'); showOrb(); break
      case 'success':
        sa(stateR.current, 'h2h-hop 1.1s ease-in-out 2')
        sa(tailR.current, 'h2h-spin 1.1s ease-in-out 2')
        so(sparkleR.current, 1); break
      case 'arrived': earsF(); showOrb(); break
      case 'sleepy':
        so(zzzR.current, 1)
        sa(eyesR.current, 'none'); st(eyesR.current, 'scaleY(0.14) translateY(3px)')
        sa(headR.current, 'h2h-doze 3.2s ease-in-out infinite')
        sa(bodyR.current, 'h2h-breathe 5.6s ease-in-out infinite')
        sa(tailR.current, 'h2h-tail 6s ease-in-out infinite')
        sa(earLR.current, 'none'); st(earLR.current, 'rotate(16deg)')
        sa(earRR.current, 'none'); st(earRR.current, 'rotate(-16deg)')
        sa(floatR.current, 'h2h-floatsoft 6.5s ease-in-out infinite'); break
      case 'eating':
        so(foodR.current, 1); earsF()
        sa(headR.current, 'h2h-nibble .65s ease-in-out infinite')
        sa(tailR.current, 'h2h-tail 2.4s ease-in-out infinite'); break
      case 'stretch':
        sa(stateR.current, 'h2h-stretch 2.6s ease-in-out 1')
        sa(tailR.current, 'h2h-tailfast 1.1s ease-in-out infinite'); earsF(); break
      case 'lookaround':
        sa(headR.current, 'h2h-lookaround 3s ease-in-out 1')
        sa(earLR.current, 'h2h-ear 1.4s ease-in-out infinite')
        sa(earRR.current, 'h2h-ear 1.6s ease-in-out infinite'); break
      case 'questioning': sa(headR.current, 'h2h-tiltosc 3s ease-in-out infinite'); break
      case 'wrong': sa(headR.current, 'h2h-shake .5s ease-in-out 2'); break
      case 'handoff':
        earsF(); so(orbWrapR.current, 1)
        sa(orbR.current, 'h2h-handoff 1s ease-in forwards'); break
      case 'sad':
        sa(stateR.current, 'h2h-sad 4.5s ease-in-out infinite')
        st(headR.current, 'translateY(5px) rotate(-3deg)')
        sa(earLR.current, 'none'); st(earLR.current, 'rotate(20deg)')
        sa(earRR.current, 'none'); st(earRR.current, 'rotate(-20deg)')
        sa(tailR.current, 'h2h-tail 6s ease-in-out infinite')
        sa(bodyR.current, 'h2h-breathe 5.5s ease-in-out infinite'); break
    }
  }, [])

  useEffect(() => { mascotRef.current = mascot; apply(mascot) }, [mascot, apply])

  useEffect(() => {
    const v = spirit ? '1' : '0'
    ;[glowEyesR, glowTailR, glowBodyR, glowPartsR].forEach(r => { if (r.current) r.current.style.opacity = v })
    if (fireR.current) fireR.current.style.opacity = spirit ? '1' : 'var(--pc-night)'
    if (stateR.current) {
      stateR.current.style.filter = spirit
        ? 'saturate(.22) brightness(1.32) hue-rotate(8deg) drop-shadow(0 0 9px rgba(140,205,250,.7)) drop-shadow(0 0 24px rgba(175,225,255,.5))'
        : 'none'
    }
  }, [spirit])

  // eyes + head follow the pointer while calm
  useEffect(() => {
    const update = () => {
      const g = gazeR.current; if (!g) return
      if (!calm.current || !ptr.current.has) { g.style.transform = 'translate(0px,0px)'; return }
      const fl = floatR.current; if (!fl) return
      const r = fl.getBoundingClientRect()
      const dx = ptr.current.x - (r.left + r.width / 2)
      const dy = ptr.current.y - (r.top + r.height * 0.4)
      g.style.transform = `translate(${Math.max(-6, Math.min(6, dx * 0.02))}px,${Math.max(-4, Math.min(4, dy * 0.02))}px)`
      if (headR.current) {
        const rot = Math.max(-5, Math.min(5, dx * 0.013))
        headR.current.style.transform = (headBase.current !== 'none' ? headBase.current + ' ' : '') + `rotate(${rot}deg)`
      }
    }
    const onMove = (e: PointerEvent) => {
      ptr.current = { x: e.clientX, y: e.clientY, has: true }
      if (raf.current) return
      raf.current = requestAnimationFrame(() => { raf.current = null; update() })
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (raf.current) cancelAnimationFrame(raf.current)
      if (petT.current) clearTimeout(petT.current)
    }
  }, [])

  const onPet = useCallback(() => {
    const cur = mascotRef.current
    if (cur === 'carrying' || cur === 'success' || cur === 'handoff') return
    const hop = () => {
      const g = stateR.current
      if (g) { g.style.animation = 'none'; void g.getBoundingClientRect(); g.style.animation = 'h2h-hop 0.7s ease-in-out 1' }
      if (tailR.current) tailR.current.style.animation = 'h2h-tailfast 0.28s ease-in-out 5'
      if (sparkleR.current) sparkleR.current.style.opacity = '1'
      if (petT.current) clearTimeout(petT.current)
      petT.current = setTimeout(() => apply(mascotRef.current), 850)
    }
    if (cur !== 'idle' && cur !== 'ready' && cur !== 'arrived') { setMascot('idle'); requestAnimationFrame(hop) }
    else hop()
  }, [apply, setMascot])

  return (
    <div className="pointer-events-none relative z-[2] mx-auto -mb-2 mt-0 aspect-[19/16] w-[210px] max-w-[60vw] overflow-hidden sm:absolute sm:overflow-visible sm:inset-0 sm:m-0 sm:aspect-auto sm:w-auto sm:max-w-none">
      <svg
        aria-hidden="true"
        viewBox={wide ? SCENE_VIEWBOX : '150 440 380 320'}
        preserveAspectRatio={wide ? SCENE_FIT : 'xMidYMax meet'}
        className="absolute inset-0 block h-full w-full overflow-visible"
      >
        <defs>
          <filter id="fox-paper" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="1.2" dy="2.5" stdDeviation="1.6" style={{ floodColor: 'var(--pc-shadow)', floodOpacity: 'var(--pc-shOp)' } as React.CSSProperties} />
          </filter>
          <filter id="h2h-sglow" x="-180%" y="-180%" width="460%" height="460%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* small screens: the mossy rock the fox sits on (on wide screens it's part of the scene) */}
        {!wide && (
          <g>
            <path d="M110,900 C116,790 170,724 270,706 C370,690 480,704 540,744 C580,772 600,830 606,900 Z" fill="var(--pc-rock2)" />
            <path d="M140,770 C180,722 260,704 330,702 C420,700 494,716 536,748 C476,738 404,732 330,736 C252,740 192,754 140,770 Z" fill="var(--pc-leaf2)" />
            <path d="M170,752 C214,720 280,710 340,710 C410,710 466,720 500,736 C440,728 380,726 320,730 C260,734 210,742 170,752 Z" fill="var(--pc-leaf)" />
          </g>
        )}

        {/* FOX (tap target for touch; keyboard users use the Pet button) */}
        <g onClick={onPet} transform="translate(338,714) scale(1.25) translate(-130,-222)" style={{ pointerEvents: 'auto', cursor: 'pointer' }}>
          <g ref={floatR}>
            <g ref={stateR} style={{ ...fb, transformOrigin: '50% 100%' }}>
              <g ref={tailR} style={{ ...fb, transformOrigin: '8% 96%' }}>
                <g filter={PAPER}>
                  <polygon points="158,150 214,150 226,108 168,132" fill="#d98f54" />
                  <polygon points="168,132 226,108 220,82 182,110" fill="#c87a45" />
                  <polygon points="182,110 220,82 200,64 178,96" fill="#f3ead8" />
                  <polygon points="158,150 168,132 182,170" fill="#c87a45" />
                  <path d="M200,64 l4,6 l3,-4 l2,7 l4,-3 M186,104 l5,2" stroke="#e9dcc2" strokeWidth="1.2" fill="none" />
                </g>
                <g ref={glowTailR} style={{ opacity: 0 }}>
                  <ellipse cx="196" cy="84" rx="15" ry="11" fill="#b6e6ff" filter="url(#h2h-sglow)" opacity="0.62" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-spiritpulse 4.2s ease-in-out infinite', animationDelay: '.9s' }} />
                </g>
              </g>
              <g ref={bodyR} style={{ ...fb, transformOrigin: '50% 92%' }}>
                <g filter={PAPER}>
                  <polygon points="96,124 164,124 178,212 82,212" fill="#d98f54" />
                  <polygon points="96,124 130,118 164,124 130,150" fill="#e3a86b" />
                  <polygon points="116,132 144,132 152,212 108,212" fill="#f3ead8" />
                  <path d="M116,150 l4,4 l-3,4 l4,4 M144,150 l-4,4 l3,4 l-4,4 M124,184 l3,4 l3,-4 l3,4" stroke="#e9dcc2" strokeWidth="1.3" fill="none" />
                  <polygon points="86,168 104,168 100,214 80,214" fill="#c87a45" />
                  <polygon points="156,168 174,168 180,214 160,214" fill="#c87a45" />
                  <polygon points="98,206 122,206 120,222 96,222" fill="#3a2e26" />
                  <polygon points="138,206 162,206 164,222 140,222" fill="#3a2e26" />
                  <path d="M103,222 v-5 M110,222 v-5 M145,222 v-5 M152,222 v-5" stroke="#5a4a3e" strokeWidth="1.2" />
                </g>
                {/* red shrine bandana with a torii mark and a little bell */}
                <g filter={PAPER}>
                  <polygon points="98,128 162,128 152,144 130,170 108,144" fill="var(--pc-bib)" />
                  <polygon points="98,128 162,128 158,135 102,135" fill="var(--pc-vermilion2)" />
                  <path d="M124,146 h12 M125,149 h10 M126.5,149 v7 M133.5,149 v7" stroke="#fff3e0" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="130" cy="170" r="3" fill="var(--pc-gold)" />
                </g>
                <g ref={glowBodyR} style={{ opacity: 0 }}>
                  <ellipse cx="130" cy="172" rx="13" ry="19" fill="#7ec8f5" filter="url(#h2h-sglow)" opacity="0.42" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-spiritpulse 4.2s ease-in-out infinite' }} />
                  <ellipse cx="109" cy="216" rx="10" ry="6" fill="#b6e6ff" filter="url(#h2h-sglow)" opacity="0.6" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-spiritpulse 4.2s ease-in-out infinite', animationDelay: '1.1s' }} />
                  <ellipse cx="152" cy="216" rx="10" ry="6" fill="#b6e6ff" filter="url(#h2h-sglow)" opacity="0.6" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-spiritpulse 4.2s ease-in-out infinite', animationDelay: '1.6s' }} />
                </g>
              </g>
              <g ref={orbWrapR} style={{ opacity: 0 }}>
                <g ref={orbR} style={{ ...fb, transformOrigin: '50% 50%' }}>
                  <circle cx="130" cy="196" r="26" fill="rgba(233,200,119,.28)" />
                  <circle cx="130" cy="196" r="16" fill="#e9c877" />
                  <polygon points="130,180 144,196 130,212 116,196" fill="#f4e3a6" />
                  <circle cx="124" cy="190" r="4" fill="#fff8df" />
                </g>
              </g>
              <g ref={headR} style={{ ...fb, transformOrigin: '50% 96%' }}>
                <g ref={earLR} style={{ ...fb, transformOrigin: '60% 100%' }}>
                  <g filter={PAPER}>
                    <polygon points="92,88 76,28 124,66" fill="#c87a45" />
                    <polygon points="98,82 86,44 118,66" fill="#4a3a32" />
                    <polygon points="100,78 90,52 112,70" fill="#f3ead8" />
                  </g>
                </g>
                <g ref={earRR} style={{ ...fb, transformOrigin: '40% 100%' }}>
                  <g filter={PAPER}>
                    <polygon points="168,88 184,28 136,66" fill="#c87a45" />
                    <polygon points="162,82 174,44 142,66" fill="#4a3a32" />
                    <polygon points="160,78 170,52 148,70" fill="#f3ead8" />
                  </g>
                </g>
                <g filter={PAPER}>
                  <polygon points="98,70 130,56 162,70 170,100 90,100" fill="#d98f54" />
                  <polygon points="98,70 130,56 162,70 130,94" fill="#e3a86b" />
                  <path d="M122,64 l-4,-8 M138,64 l4,-8" stroke="var(--pc-vermilion)" strokeWidth="2.6" strokeLinecap="round" />
                  <polygon points="90,100 76,116 116,128 110,102" fill="#f3ead8" />
                  <polygon points="170,100 184,116 144,128 150,102" fill="#f3ead8" />
                  <path d="M76,116 l5,-2 l-1,5 l5,-1 M184,116 l-5,-2 l1,5 l-5,-1" stroke="#f3ead8" strokeWidth="2" fill="none" strokeLinejoin="round" />
                  <polygon points="106,102 130,142 154,102 130,120" fill="#f7f0e0" />
                  <polygon points="106,102 130,120 154,102" fill="#e9dcc2" />
                </g>
                <g ref={gazeR} style={fb}>
                  <polygon points="123,126 137,126 130,138" fill="#3a3328" />
                  <g ref={eyesR} style={{ ...fb, transformOrigin: '50% 50%' }}>
                    <polygon points="108,100 121,97 119,109 107,107" fill="#3a3328" />
                    <polygon points="152,100 139,97 141,109 153,107" fill="#3a3328" />
                    <g ref={glowEyesR} style={{ opacity: 0 }}>
                      <circle cx="113" cy="103" r="7" fill="#7ec8f5" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-spiritpulse 4.2s ease-in-out infinite' }} />
                      <circle cx="147" cy="103" r="7" fill="#7ec8f5" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-spiritpulse 4.2s ease-in-out infinite', animationDelay: '.5s' }} />
                    </g>
                    <circle cx="112" cy="101" r="1.7" fill="#fff" />
                    <circle cx="148" cy="101" r="1.7" fill="#fff" />
                  </g>
                </g>
              </g>
              <g ref={sparkleR} style={{ opacity: 0 }}>
                <polygon points="70,70 74,82 86,86 74,90 70,102 66,90 54,86 66,82" fill="#f4e3a6" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sparkle 1.5s ease-out infinite' }} />
                <polygon points="196,76 199,86 209,89 199,92 196,102 193,92 183,89 193,86" fill="#fff8df" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sparkle 1.5s ease-out infinite', animationDelay: '.35s' }} />
                <polygon points="120,34 123,44 133,47 123,50 120,60 117,50 107,47 117,44" fill="#f4e3a6" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sparkle 1.5s ease-out infinite', animationDelay: '.7s' }} />
                <polygon points="170,40 172,48 180,50 172,52 170,60 168,52 160,50 168,48" fill="#fff8df" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sparkle 1.5s ease-out infinite', animationDelay: '.2s' }} />
              </g>
              <g ref={zzzR} style={{ opacity: 0 }}>
                {[{ x: 166, y: 78, s: 15, c: '#8b93c6', d: '0s' }, { x: 176, y: 64, s: 19, c: '#7c84ba', d: '1.2s' }, { x: 188, y: 50, s: 23, c: '#6e76ac', d: '2.4s' }].map(z => (
                  <text key={z.d} x={z.x} y={z.y} fontFamily="Fredoka,sans-serif" fontWeight="600" fontSize={z.s} fill={z.c} style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-zzz 3.6s ease-out infinite', animationDelay: z.d }}>z</text>
                ))}
              </g>
              <g ref={foodR} style={{ opacity: 0 }}>
                <g style={{ ...fb, transformOrigin: '50% 100%', animation: 'h2h-foodbob 1.9s ease-in-out infinite' }}>
                  <ellipse cx="130" cy="158" rx="15" ry="6" fill="rgba(74,65,51,.16)" />
                  <circle cx="124" cy="150" r="6.5" fill="#c0506a" />
                  <circle cx="135" cy="152" r="5.5" fill="#a8415a" />
                  <circle cx="130" cy="146" r="5" fill="#cf6178" />
                  <polygon points="124,143 128,135 132,143" fill="#7a8b5a" />
                  <circle cx="122" cy="148" r="1.3" fill="#f2c3cf" />
                </g>
              </g>
            </g>
            <g ref={fireR} style={{ opacity: 'var(--pc-night)', transition: 'opacity .6s ease' }}>
              <g style={{ ...fb, transformOrigin: '50% 100%', animation: 'h2h-foxfire 3.4s ease-in-out infinite' }}>
                <path d="M62,66 C72,54 73,44 62,30 C51,44 52,54 62,66 Z" fill="#8fd2f5" filter="url(#h2h-sglow)" opacity="0.85" />
                <path d="M62,62 C68,53 69,46 62,38 C55,46 56,53 62,62 Z" fill="#e8fbff" />
              </g>
              <g style={{ ...fb, transformOrigin: '50% 100%', animation: 'h2h-foxfire2 3.9s ease-in-out infinite', animationDelay: '1.1s' }}>
                <path d="M210,58 C218,48 219,40 210,28 C201,40 202,48 210,58 Z" fill="#8fd2f5" filter="url(#h2h-sglow)" opacity="0.8" />
                <path d="M210,55 C215,47 216,42 210,35 C204,42 205,47 210,55 Z" fill="#e8fbff" />
              </g>
              <g style={{ ...fb, transformOrigin: '50% 100%', animation: 'h2h-foxfire 4.6s ease-in-out infinite', animationDelay: '.5s' }}>
                <path d="M36,118 C42,110 43,104 36,95 C29,104 30,110 36,118 Z" fill="#b6e6ff" filter="url(#h2h-sglow)" opacity="0.75" />
                <path d="M36,115 C40,109 41,105 36,99 C31,105 32,109 36,115 Z" fill="#e8fbff" />
              </g>
            </g>
            <g ref={glowPartsR} style={{ opacity: 0 }}>
              <circle cx="108" cy="128" r="3" fill="#7ec8f5" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sp1 4.6s ease-out infinite' }} />
              <circle cx="152" cy="128" r="2.5" fill="#b6e6ff" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sp2 5.2s ease-out infinite', animationDelay: '1.3s' }} />
              <circle cx="130" cy="116" r="3" fill="#7ec8f5" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sp3 4.8s ease-out infinite', animationDelay: '.7s' }} />
              <circle cx="177" cy="122" r="2.5" fill="#b6e6ff" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sp4 5.5s ease-out infinite', animationDelay: '2.1s' }} />
              <circle cx="162" cy="112" r="2" fill="#97d8f7" filter="url(#h2h-sglow)" style={{ ...fb, transformOrigin: '50% 50%', animation: 'h2h-sp5 4.2s ease-out infinite', animationDelay: '3.4s' }} />
            </g>
          </g>
        </g>
      </svg>

      {/* caption + pet button (desktop) */}
      <p aria-hidden="true" className="pointer-events-none absolute left-[30px] top-[112px] hidden max-w-[200px] font-display text-[13.5px] leading-[1.35] tracking-[.2px] text-soft [text-shadow:0_1px_2px_var(--parch)] sm:block">
        {CAPTIONS[mascot]}
      </p>
      <button
        type="button"
        onClick={onPet}
        className="pc-paper pointer-events-auto absolute left-[30px] top-[160px] hidden cursor-pointer items-center gap-[7px] rounded-[13px] border border-line bg-parch px-3.5 py-2 font-display text-[13px] font-semibold text-ink shadow-chip transition hover:-translate-y-px sm:flex"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none">
          <ellipse cx="12" cy="15.5" rx="5" ry="4" fill="#d98f54" />
          <ellipse cx="6.5" cy="9.5" rx="2" ry="2.6" fill="#c87a45" />
          <ellipse cx="11" cy="6.8" rx="2" ry="2.8" fill="#c87a45" />
          <ellipse cx="16" cy="8" rx="2" ry="2.7" fill="#c87a45" />
          <ellipse cx="19.5" cy="12" rx="1.8" ry="2.4" fill="#c87a45" />
        </svg>
        Pet Myobu
      </button>
    </div>
  )
}
