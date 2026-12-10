// Teledysk do piosenki „Czarny kogut” z gry Black Cock.
// Sceny są ułożone pod tekst (czasy słów z js/lyrics.js), postacie podskakują w rytm (~94 BPM).
import React, { createContext, useContext, useState } from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate,
  spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';
// @ts-ignore – zwykły moduł JS gry (ten sam tekst i czasy co karaoke na ekranie tytułowym)
import { LYRICS } from '../../js/lyrics.js';

type Word = [string, number, number];
const LINES = LYRICS as Word[][];

export const FPS = 30;
export const SONG = 101.12;
export const DURATION = Math.ceil(SONG * FPS);

// rytm utworu (wyznaczony z nagrania): 94,15 BPM, pierwsze uderzenie 0,216 s
const BEAT = 60 / 94.15;
const BEAT0 = 0.216;
const beatPhase = (t: number) => ((((t - BEAT0) / BEAT) % 1) + 1) % 1;
const beatPulse = (t: number) => Math.exp(-beatPhase(t) * 5);
const beatIndex = (t: number) => Math.floor((t - BEAT0) / BEAT);

const A = (n: string) => staticFile('assets/' + n);
const W = 1920, H = 1080;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ---------- czcionka z gry (Bangers)
const useBangers = () => {
  const [handle] = useState(() => delayRender('font'));
  React.useEffect(() => {
    const faces = [
      new FontFace('Bangers', `url(${A('fonts/bangers-latin-400-normal.woff2')})`, { unicodeRange: 'U+0000-00FF, U+2000-206F' }),
      new FontFace('Bangers', `url(${A('fonts/bangers-latin-ext-400-normal.woff2')})`, { unicodeRange: 'U+0100-02BA' }),
    ];
    Promise.all(faces.map((f) => f.load())).then((fs) => {
      fs.forEach((f) => document.fonts.add(f));
      continueRender(handle);
    }).catch(() => continueRender(handle));
  }, [handle]);
};

// ---------- czas w sekundach wewnątrz sceny i globalnie
const useSec = () => {
  const f = useCurrentFrame();
  return f / FPS;
};

// ---------- elementy wspólne
const Bg: React.FC<{ src: string; zoom?: [number, number]; dur: number; dark?: number; pan?: number }> = ({ src, zoom = [1.05, 1.15], dur, dark = 0, pan = 0 }) => {
  const t = useSec();
  const z = interpolate(t, [0, dur], zoom, { extrapolateRight: 'clamp' });
  const x = interpolate(t, [0, dur], [0, pan], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={A(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z}) translateX(${x}px)` }} />
      {dark > 0 && <AbsoluteFill style={{ background: `rgba(10,5,0,${dark})` }} />}
    </AbsoluteFill>
  );
};

// promienie komiksowe w tle
const Burst: React.FC<{ c1: string; c2: string }> = ({ c1, c2 }) => {
  const t = useSec();
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: c2 }}>
      <div style={{
        position: 'absolute', left: W / 2 - 1600, top: H / 2 - 1600, width: 3200, height: 3200,
        background: `repeating-conic-gradient(${c1} 0deg 10deg, ${c2} 10deg 20deg)`,
        transform: `rotate(${t * 12}deg) scale(${1 + beatPulse(t) * 0.04})`,
      }} />
      <AbsoluteFill style={{ background: 'radial-gradient(circle, rgba(255,255,255,.35) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,.45) 100%)' }} />
    </AbsoluteFill>
  );
};

// postać: x, y = środek podstawy (stopy), h = wysokość w px
const Sprite: React.FC<{
  src: string; x: number; y: number; h: number; flip?: boolean; rot?: number; scale?: number;
  bob?: number; squash?: boolean; opacity?: number; shadow?: boolean;
}> = ({ src, x, y, h, flip, rot = 0, scale = 1, bob = 0, squash = true, opacity = 1, shadow = true }) => {
  const t = useSec() + useContext(SceneStart);
  const p = beatPulse(t);
  const dy = -bob * Math.sin(beatPhase(t) * Math.PI);
  const sx = squash ? 1 + p * 0.06 : 1, sy = squash ? 1 - p * 0.06 : 1;
  return (
    <div style={{ position: 'absolute', left: x, top: y + dy, width: 0, height: 0, opacity }}>
      {shadow && <div style={{ position: 'absolute', left: -h * 0.32 * scale, top: -h * 0.04 * scale - dy, width: h * 0.64 * scale, height: h * 0.08 * scale, borderRadius: '50%', background: 'rgba(0,0,0,.28)', filter: 'blur(6px)' }} />}
      <Img src={A(src)} style={{
        position: 'absolute', bottom: 0, height: h, left: '50%',
        transformOrigin: '50% 100%',
        transform: `translateX(-50%) scale(${(flip ? -1 : 1) * scale * sx}, ${scale * sy}) rotate(${rot}deg)`,
        filter: 'drop-shadow(0 6px 0 rgba(0,0,0,.25))',
      }} />
    </div>
  );
};
// początek sceny w utworze – Sprite liczy podskoki względem rytmu całej piosenki
const SceneStart = createContext(0);

// napis komiksowy z wyskokiem
const Pop: React.FC<{ text: string; x: number; y: number; at: number; size?: number; rot?: number; color?: string; until?: number }> = ({ text, x, y, at, size = 150, rot = -8, color = '#ffd21f', until = 99 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at * fps, fps, config: { damping: 9, stiffness: 160 } });
  const out = interpolate(f, [until * fps, until * fps + 6], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (f < at * fps) return null;
  const wob = Math.sin(f / 3) * 2;
  return (
    <div style={{
      position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot + wob}deg) scale(${s})`, opacity: out,
      fontFamily: 'Bangers', fontSize: size, color, letterSpacing: 4, whiteSpace: 'nowrap',
      WebkitTextStroke: `${size / 12}px #000`, paintOrder: 'stroke fill',
      textShadow: `0 ${size / 14}px 0 #000`,
    }}>{text}</div>
  );
};

// fale dźwięku (kukuryku)
const Rings: React.FC<{ x: number; y: number; at: number; n?: number; color?: string }> = ({ x, y, at, n = 4, color = '#fff' }) => {
  const t = useSec() - at;
  if (t < 0) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const k = (t - i * 0.18) / 1.1;
        if (k < 0 || k > 1) return null;
        const r = 80 + k * 900;
        return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `${18 * (1 - k)}px solid ${color}`, opacity: 1 - k }} />;
      })}
    </>
  );
};

// serduszka unoszące się nad gniazdami
const Hearts: React.FC<{ x: number; y: number; at: number; n?: number }> = ({ x, y, at, n = 6 }) => {
  const t = useSec() - at;
  if (t < 0) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const k = (t - i * 0.15) / 1.6;
        if (k < 0 || k > 1) return null;
        const dx = Math.sin(i * 2.3 + k * 6) * 40 + (i - n / 2) * 18;
        return <div key={i} style={{ position: 'absolute', left: x + dx, top: y - k * 260, fontSize: 70 + (i % 3) * 16, opacity: 1 - k * k, transform: `translate(-50%,-50%) scale(${0.5 + k})` }}>❤️</div>;
      })}
    </>
  );
};

// błysk przy cięciu
const Flash: React.FC<{ color?: string }> = ({ color = '#fff' }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 7], [0.75, 0], { extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: 'none' }} />;
};

// wjazd sceny: krótki „zoom punch”
const Punch: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14, stiffness: 120 } });
  return <AbsoluteFill style={{ transform: `scale(${1.12 - 0.12 * s})` }}>{children}</AbsoluteFill>;
};

const lerp = (t: number, a: number, b: number, v0: number, v1: number, ease = Easing.inOut(Easing.quad)) =>
  interpolate(t, [a, b], [v0, v1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
const arc = (t: number, a: number, b: number, hgt: number) => { const k = clamp01((t - a) / (b - a)); return -4 * hgt * k * (1 - k); };

// ---------- sceny (t = sekundy od początku sceny, T = sekundy utworu)
type SceneProps = { start: number; dur: number };

const Intro: React.FC<SceneProps> = ({ dur }) => (
  <>
    <Bg src="splash.png" dur={dur} zoom={[1.0, 1.18]} />
    <Pop text="JOŁ!" x={1500} y={260} at={1.4} until={3.6} size={190} rot={10} />
  </>
);

const Strut: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec(), T = start + t;
  const step = beatIndex(T) % 2;
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = spring({ frame: f - 6, fps, config: { damping: 8, stiffness: 110 } });
  return (
    <>
      <Bg src="bg_farm.png" dur={dur} zoom={[1.05, 1.12]} />
      <div style={{
        position: 'absolute', left: W / 2, top: 230, transform: `translate(-50%,-50%) rotate(-4deg) scale(${title * (1 + beatPulse(T) * 0.06)})`,
        fontFamily: 'Bangers', fontSize: 260, color: '#ffd21f', WebkitTextStroke: '22px #000', paintOrder: 'stroke fill',
        textShadow: '0 18px 0 #000', letterSpacing: 8, whiteSpace: 'nowrap',
      }}>BLACK COCK</div>
      <Sprite src="hen_brown_happy.png" x={lerp(t, 0, dur, 1450, 1400)} y={840} h={260} bob={26} />
      <Sprite src="hen_white_curious.png" x={1700} y={900} h={250} bob={18} flip />
      <Sprite src="hen_brown_front.png" x={260} y={880} h={240} bob={22} />
      <Sprite src="chick.png" x={lerp(t, 4, dur, -200, 2100)} y={990} h={120} bob={30} rot={step ? 6 : -6} />
      <Sprite src="rooster_side.png" x={lerp(t, 0, dur - 1, -300, 2200, Easing.linear)} y={1000} h={420} bob={34} rot={step ? 4 : -4} />
    </>
  );
};

const VerseNests: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec(), T = start + t;
  return (
    <>
      <Bg src="bg_farm.png" dur={dur} zoom={[1.15, 1.25]} pan={-40} />
      {[1050, 1380, 1710].map((x, i) => (
        <Sprite key={x} src="hen_nest.png" x={x} y={880 + (i % 2) * 40} h={300} bob={8 + i * 2} />
      ))}
      <Sprite src="rooster_front.png" x={lerp(t, 0, 2, -200, 480)} y={1010} h={560} bob={30} rot={Math.sin(T * 3) * 3} />
      <Pop text="GRZMOT!" x={1380} y={330} at={31.45 - start} until={33.2 - start} size={170} />
      <Hearts x={1380} y={640} at={31.5 - start} n={8} />
      <Pop text="KO-KO-KO!" x={1100} y={300} at={35.9 - start} until={37.6 - start} size={140} rot={6} color="#fff" />
      <Hearts x={1050} y={640} at={36.4 - start} />
    </>
  );
};

const Hatch: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec(), T = start + t;
  const jumpA = 43.3 - start, jumpB = 44.3 - start;
  const rx = lerp(t, jumpA, jumpB, 420, 960);
  const ry = 1000 + arc(t, jumpA, jumpB, 260) - (t > jumpB ? 120 : 0);
  const chicks = [46.2, 46.55, 47.3, 47.7, 48.1];
  const onNest = t > jumpB;
  return (
    <>
      <Bg src="bg_farm2.jpg" dur={dur} zoom={[1.1, 1.18]} />
      <Sprite src="nest_eggs.png" x={960} y={900} h={230} bob={0} squash={false} />
      <Sprite src="hen_brown_side.png" x={1500} y={930} h={300} bob={20} flip />
      <Sprite src="hen_white_side.png" x={1750} y={880} h={280} bob={14} flip />
      <Sprite src={t < jumpA ? 'rooster_side.png' : onNest ? 'rooster_crow.png' : 'rooster_jump.png'} x={rx} y={onNest ? 880 : ry} h={onNest ? 460 : 480} bob={t < jumpA ? 30 : onNest ? 18 : 0} />
      <Pop text="HOP!" x={700} y={420} at={jumpA} until={jumpB + 0.6} size={150} rot={-10} />
      {chicks.map((c, i) => {
        const k = t - (c - start);
        if (k < 0) return null;
        return <Sprite key={i} src={k < 0.35 ? 'chick_egg.png' : 'chick.png'} x={[300, 520, 1280, 1500, 1720][i]} y={1040 + arc(k, 0, 0.35, 60)} h={k < 0.35 ? 150 : 170} bob={26} rot={Math.sin(T * 6 + i) * 8} scale={Math.min(1, k * 4)} />;
      })}
      <Pop text="PIP! PIP!" x={960} y={320} at={46.2 - start} size={150} rot={5} color="#fff36b" />
    </>
  );
};

const Chorus: React.FC<SceneProps> = ({ start }) => {
  const t = useSec(), T = start + t;
  const p = beatPulse(T);
  return (
    <>
      <Burst c1="#ffb21a" c2="#ff7a00" />
      <Sprite src="hen_brown_happy.png" x={420} y={1000} h={360} bob={40} rot={Math.sin(T * 4) * 6} />
      <Sprite src="hen_white_panic.png" x={1520} y={1000} h={360} bob={40} flip rot={Math.sin(T * 4 + 1) * 6} />
      <Sprite src="rooster_crow.png" x={W / 2} y={1040} h={760} bob={20} scale={1 + p * 0.05} />
      <Pop text="RZĄDZI!" x={W / 2} y={170} at={49.2 - start} size={170} rot={-4} />
    </>
  );
};

const FoxIn: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec();
  const a = 0.1, b = 1.0;
  const landed = t > b;
  const fx = landed ? lerp(t, b + 0.35, dur, 760, 1150, Easing.linear) : lerp(t, a, b, -100, 760, Easing.linear);
  const fy = landed ? 960 : 960 + arc(t, a, b, 300);
  const src = !landed ? 'fox_jump.png' : t < b + 0.35 ? 'fox_touchdown.png' : 'fox_sneak.png';
  return (
    <>
      <Bg src="bg_farm2.jpg" dur={dur} zoom={[1.2, 1.28]} pan={30} dark={0.15} />
      <Sprite src="hen_white_curious.png" x={1600} y={940} h={300} bob={10} flip />
      <Sprite src={src} x={fx} y={fy} h={landed && t > b + 0.35 ? 250 : 330} bob={0} />
      <Pop text="LIS!" x={1350} y={300} at={0.8} size={180} rot={8} color="#ff8a2a" />
    </>
  );
};

const CrowScare: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec();
  const crowAt = 57.45 - start;
  const runK = t - crowAt;
  return (
    <>
      <Bg src="bg_farm2.jpg" dur={dur} zoom={[1.18, 1.22]} />
      <Rings x={560} y={520} at={crowAt} n={5} />
      <Sprite src={t < crowAt ? 'rooster_side.png' : 'rooster_crow.png'} x={lerp(t, 0, 0.8, -200, 560)} y={1020} h={600} bob={24} />
      {runK < 0
        ? <Sprite src="fox_crouch.png" x={1350} y={960} h={210} bob={0} />
        : <Sprite src={Math.floor(runK * 8) % 2 ? 'fox_run1.png' : 'fox_run2.png'} x={1350 + runK * 1200} y={960 - Math.abs(Math.sin(runK * 12)) * 30} h={300} bob={0} squash={false} />}
      <Pop text="KUKURYKU!" x={1100} y={260} at={crowAt} size={200} rot={-6} />
    </>
  );
};

const Farmer: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec(), T = start + t;
  const walkEnd = 61.0 - start;
  const step = beatIndex(T * 2) % 2;
  return (
    <>
      <Bg src="bg_farm.png" dur={dur} zoom={[1.1, 1.2]} pan={-50} />
      <Sprite src="hen_brown_curious.png" x={350} y={950} h={260} bob={14} />
      {t < walkEnd
        ? <Sprite src={step ? 'farmer_side1.png' : 'farmer_side2.png'} x={lerp(t, 0, walkEnd, 2100, 1250, Easing.linear)} y={1000} h={640} bob={10} flip squash={false} />
        : <Sprite src="farmer_front.png" x={1250} y={1040} h={760} bob={8} scale={lerp(t, walkEnd, walkEnd + 0.4, 1, 1.12, Easing.out(Easing.back(2)))} />}
      <Sprite src="rooster_side.png" x={700} y={1000} h={380} bob={30} rot={Math.sin(T * 5) * 5} />
      <Pop text="GRRR!" x={1300} y={230} at={walkEnd + 0.2} size={170} rot={8} color="#ff5a3a" />
    </>
  );
};

const Jail: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec(), T = start + t;
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  const slam = 65.5 - start;
  const drop = spring({ frame: f - slam * fps, fps, config: { damping: 10, stiffness: 180 } });
  const shake = t > slam ? Math.exp(-(t - slam) * 4) * Math.sin(t * 60) * 18 : 0;
  return (
    <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
      <Bg src="bg_farm.png" dur={dur} zoom={[1.3, 1.35]} pan={60} dark={0.1} />
      {t < slam && <Sprite src="farmer_run.png" x={lerp(t, 0, slam, 1500, 1150)} y={1020} h={680} bob={12} flip />}
      {t < slam && <Sprite src="rooster_fly.png" x={lerp(t, 0, slam, 1150, 900)} y={760 + Math.sin(t * 9) * 20} h={330} bob={0} rot={-15} flip />}
      <Sprite src="solitary.png" x={W / 2} y={1030 - (1 - drop) * 1300 * (t < slam ? 1 : 0) - (t < slam ? 1300 : 0)} h={720} bob={t > slam ? 6 : 0} squash={false} />
      <Pop text="KARCER!" x={W / 2} y={190} at={slam} size={200} rot={-5} color="#ff4a2a" />
      <Pop text="♪ ♪" x={1500} y={480} at={67.6 - start} size={130} rot={12} color="#fff" />
    </AbsoluteFill>
  );
};

const BreakOut: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec();
  const a = 0.5, b = 1.6;
  return (
    <>
      <Bg src="bg_farm.png" dur={dur} zoom={[1.3, 1.32]} pan={60} />
      <Sprite src="solitary_open.png" x={W / 2} y={1030} h={720} bob={0} squash={false} />
      <Sprite src={t < a ? 'rooster_front.png' : t < b ? 'rooster_fly.png' : 'rooster_crow.png'} x={lerp(t, a, b, 1000, 1600)} y={1000 + arc(t, a, b, 380)} h={t < a ? 300 : 420} bob={t > b ? 26 : 0} scale={t < a ? lerp(t, 0, a, 0.6, 1) : 1} />
      <Pop text="WOLNOŚĆ!" x={1500} y={250} at={b - 0.2} size={170} rot={7} />
    </>
  );
};

const FoxFence: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec();
  const a = 0.35, b = 1.3;
  return (
    <>
      <Bg src="bg_farm2.jpg" dur={dur} zoom={[1.25, 1.3]} pan={-40} dark={0.12} />
      <Sprite src={t < a ? 'fox_crouch.png' : t < b ? 'fox_jump.png' : t < b + 0.4 ? 'fox_touchdown.png' : 'fox_lick.png'}
        x={lerp(t, a, b, 300, 1150, Easing.linear)} y={980 + arc(t, a, b, 420)} h={t < a ? 220 : 360} bob={0} squash={false} />
      <Pop text="HOP!" x={760} y={300} at={a + 0.2} until={b + 0.5} size={150} rot={-8} color="#ff8a2a" />
    </>
  );
};

const BigCrow: React.FC<SceneProps> = ({ start }) => {
  const t = useSec(), T = start + t;
  const flash = Math.max(0, 1 - (t % BEAT) / 0.15) * (beatIndex(T) % 4 === 0 ? 0.5 : 0);
  return (
    <>
      <Burst c1="#ff4a2a" c2="#b81808" />
      <Rings x={W / 2} y={460} at={0.4} n={6} color="#ffd21f" />
      <Sprite src="rooster_crow.png" x={W / 2} y={1060} h={880} bob={14} />
      <Pop text="KUKURYKU!" x={W / 2} y={170} at={0.4} size={220} rot={-3} />
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
    </>
  );
};

const FoxFlee: React.FC<SceneProps> = ({ start, dur }) => {
  const t = useSec();
  const fx = lerp(t, 0, dur, -300, 2300, Easing.linear);
  const run = Math.floor(t * 8) % 2;
  return (
    <>
      <Bg src="bg_farm2.jpg" dur={dur} zoom={[1.15, 1.15]} pan={-80} />
      <Sprite src={run ? 'fox_run1.png' : 'fox_run2.png'} x={fx} y={980 - Math.abs(Math.sin(t * 12)) * 30} h={320} bob={0} squash={false} />
      <Sprite src="hen_white_panic.png" x={fx + 120} y={860 - Math.abs(Math.sin(t * 12)) * 30} h={220} bob={0} rot={-15} squash={false} />
      <Sprite src="farmer_run.png" x={fx - 700} y={1030} h={620} bob={20} />
      <Pop text="STRZELBA?!" x={W / 2} y={230} at={78.0 - start} size={170} rot={5} color="#ff5a3a" />
    </>
  );
};

const Outro: React.FC<SceneProps> = ({ start, dur }) => (
  <>
    <Bg src="bg_farm.png" dur={dur} zoom={[1.2, 1.45]} pan={60} dark={0.45} />
    <Sprite src="solitary.png" x={W / 2} y={1020} h={760} bob={0} squash={false} />
    <AbsoluteFill style={{ background: 'radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,.75) 100%)' }} />
    <Pop text="FRAJER..." x={1450} y={300} at={82.4 - start} size={140} rot={8} color="#fff" until={83.5 - start} />
  </>
);

const FinalCrow: React.FC<SceneProps> = () => (
  <>
    <Burst c1="#ffd21f" c2="#ff9a00" />
    <Rings x={W / 2} y={460} at={0.3} n={6} />
    <Sprite src="rooster_crow.png" x={W / 2} y={1060} h={880} bob={14} />
    <Pop text="KUKURYKU!" x={W / 2} y={170} at={0.3} size={240} rot={-4} />
  </>
);

const EndCard: React.FC<SceneProps> = ({ dur }) => {
  // koniec bez ściemnienia: zostaje sam obrazek tytułowy w skali 1:1, żeby w grze płynnie przejść w ekran główny
  const t = useSec();
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 10, fps, config: { damping: 10 } });
  const out = interpolate(t, [dur - 3, dur - 1.8], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <>
      <Bg src="splash.png" dur={dur - 1.5} zoom={[1.18, 1.0]} />
      <div style={{
        position: 'absolute', left: W / 2, top: 930, opacity: out,
        transform: `translate(-50%,-50%) rotate(-3deg) scale(${s * (1 + beatPulse(t + 91) * 0.05)})`,
        fontFamily: 'Bangers', fontSize: 120, color: '#fff', padding: '10px 70px', borderRadius: 40, letterSpacing: 6,
        background: 'linear-gradient(#ffb347, #ff6a00)', border: '10px solid #000', boxShadow: '0 14px 0 #000',
        WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', whiteSpace: 'nowrap',
      }}>ZAGRAJ!</div>
    </>
  );
};

// ---------- karaoke (ten sam tekst, czasy i zasady co na ekranie tytułowym gry):
// trzy linijki, podświetlany środkowy wiersz; przewija się 0,15 s po pierwszym słowie następnego wiersza
const KARAOKE_HOLD = 0.15;
const lStart = (i: number) => LINES[i][0][1];
const lEnd = (i: number) => LINES[i][LINES[i].length - 1][2];
const karaokeIndex = (T: number) => {
  let idx = -1;
  for (let i = 0; i < LINES.length; i++) if (T >= lStart(i) + KARAOKE_HOLD) idx = i;
  const nx = idx + 1;
  if (idx >= 0 && T > lEnd(idx) + 1.2) idx = -1;
  if (idx < 0 && nx < LINES.length && T >= lStart(nx) - 0.6) idx = nx;
  return idx;
};

const Karaoke: React.FC = () => {
  const T = useSec();
  const idx = karaokeIndex(T);
  // płynne pojawianie się/znikanie bloku
  const visible = (x: number) => karaokeIndex(x) >= 0 ? 1 : 0;
  const o = (visible(T) + visible(T - 0.1) + visible(T - 0.2) + visible(T + 0.1) + visible(T + 0.2)) / 5;
  if (idx < 0 && o === 0) return null;
  const i = idx >= 0 ? idx : Math.max(0, karaokeIndex(T - 0.25), karaokeIndex(T + 0.25));
  // czas od zmiany wiersza (animacja przewinięcia)
  let since = 99;
  for (let k = 0; k < 10; k++) { if (karaokeIndex(T - k / FPS) !== idx) { since = k / FPS; break; } }
  const slide = since < 0.3 ? (1 - Easing.out(Easing.cubic)(since / 0.3)) * 40 : 0;
  const prev = i > 0 && lStart(i) - lEnd(i - 1) < 3 ? LINES[i - 1] : null;
  const next = i + 1 < LINES.length && lStart(i + 1) - lEnd(i) < 3 ? LINES[i + 1] : null;
  const outline = (px: number) => ({ WebkitTextStroke: `${px}px #000`, paintOrder: 'stroke fill' } as React.CSSProperties);
  const side = (line: Word[] | null) => (
    <div style={{ fontSize: 46, lineHeight: 1.2, minHeight: '1.2em', color: '#e8e0d0', opacity: 0.75, ...outline(6) }}>{line ? line.map((w) => w[0]).join(' ') : ''}</div>
  );
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 34, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ maxWidth: 1780, padding: '12px 44px', borderRadius: 30, background: 'rgba(20,10,0,.55)', textAlign: 'center', fontFamily: 'Bangers', letterSpacing: 3, overflow: 'hidden' }}>
        <div style={{ transform: `translateY(${slide}px)` }}>
          {side(prev)}
          <div style={{ fontSize: 72, lineHeight: 1.15 }}>
            {LINES[i].map(([w, t0, t1], j) => {
              const k = clamp01((T - t0) / Math.max(0.05, t1 - t0));
              return (
                <span key={j} style={{ position: 'relative', display: 'inline-block', marginRight: 18 }}>
                  <span style={{ color: '#fff', ...outline(9) }}>{w}</span>
                  <span style={{ position: 'absolute', left: 0, top: 0, color: '#ffd21f', whiteSpace: 'nowrap', clipPath: `inset(-20% ${(1 - k) * 100}% -20% -5%)`, ...outline(9) }}>{w}</span>
                </span>
              );
            })}
          </div>
          {side(next)}
        </div>
      </div>
    </div>
  );
};

// ---------- montaż
const SCENES: [number, number, React.FC<SceneProps>, string?][] = [
  [0, 13.95, Intro],
  [13.95, 27.0, Strut],
  [27.0, 38.4, VerseNests],
  [38.4, 48.55, Hatch],
  [48.55, 53.65, Chorus, '#ffd21f'],
  [53.65, 56.25, FoxIn],
  [56.25, 58.8, CrowScare],
  [58.8, 63.6, Farmer],
  [63.6, 68.75, Jail],
  [68.75, 71.35, BreakOut],
  [71.35, 74.0, FoxFence],
  [74.0, 76.55, BigCrow, '#ff4a2a'],
  [76.55, 79.6, FoxFlee],
  [79.6, 88.75, Outro],
  [88.75, 91.0, FinalCrow, '#ffd21f'],
  [91.0, SONG, EndCard],
];

export const Teledysk: React.FC = () => {
  useBangers();
  return (
    <AbsoluteFill style={{ background: '#000', fontFamily: 'Bangers' }}>
      <Audio src={A('music/czarny_kogut.mp3')} />
      {SCENES.map(([a, b, Comp, flash]) => {
        const from = Math.round(a * FPS), to = Math.round(b * FPS);
        return (
          <Sequence key={a} from={from} durationInFrames={to - from}>
            <SceneStart.Provider value={a}>
              <Punch><Comp start={a} dur={b - a} /></Punch>
              {a > 0 && <Flash color={flash} />}
            </SceneStart.Provider>
          </Sequence>
        );
      })}
      <Karaoke />
    </AbsoluteFill>
  );
};
