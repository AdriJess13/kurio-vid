import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FPS} from './shared/constants';
import {comicFont} from './shared/fonts';
import {Base} from './styles/Base';
import {PixelArt} from './styles/PixelArt';
import {ChalkBoard} from './styles/ChalkBoard';
import {GlowSketch} from './styles/GlowSketch';
import {PS2} from './styles/PS2';
import {ComicArt} from './styles/ComicArt';
import {FlatVector} from './styles/FlatVector';
import {MinimalLine} from './styles/MinimalLine';
import {CGIMotion} from './styles/CGIMotion';
import {LegoStyle} from './styles/LegoStyle';
import {Explainer3D} from './styles/Explainer3D';

/** YouTube Short for @kurio: one office walk, ten styles. */
const SEGMENTS: {name: string; C: React.FC; color: string; labelY?: number}[] = [
  {name: 'PIXEL ART', C: PixelArt, color: '#6daa2c', labelY: 1270},
  {name: 'PIZARRA', C: ChalkBoard, color: '#f3e27a'},
  {name: 'BRILLO DORADO', C: GlowSketch, color: '#ffc54d'},
  {name: 'RETRO PS2', C: PS2, color: '#f59a45'},
  {name: 'CÓMIC', C: ComicArt, color: '#e3262f', labelY: 1715},
  {name: 'FLAT VECTOR', C: FlatVector, color: '#9fd0ff'},
  {name: 'LÍNEA MÍNIMA', C: MinimalLine, color: '#ffffff'},
  {name: 'CGI CINEMÁTICO', C: CGIMotion, color: '#38e8ff'},
  {name: 'BLOQUES DE JUGUETE', C: LegoStyle, color: '#ffcd1c'},
  {name: 'EXPLAINER 3D', C: Explainer3D, color: '#7fd8be'},
];

export const INTRO = Math.round(2.2 * FPS);
export const SEG = Math.round(3.5 * FPS);
export const SEG_SKIP = Math.round(1.2 * FPS); // start each style 1.2 s in, so the slip (2.7 s) lands 1.5 s into the clip
export const OUTRO = Math.round(3.3 * FPS);
export const SHORT_DURATION = INTRO + SEGMENTS.length * SEG + OUTRO;
export const SLIP_IN_SEG = Math.round(2.7 * FPS) - SEG_SKIP;

const stroke = (w: number, c = '#000') => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as const});

const Handle: React.FC = () => (
  <div style={{position: 'absolute', right: 40, bottom: 230, fontFamily: comicFont, fontSize: 52, color: '#fff', opacity: 0.85, letterSpacing: 2, ...stroke(8)}}>
    @kurio
  </div>
);

const Label: React.FC<{i: number; name: string; color: string; y?: number}> = ({i, name, color, y = 1500}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 12, stiffness: 160}});
  const out = interpolate(f, [SEG - 10, SEG], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* progress dots */}
      <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14}}>
        {SEGMENTS.map((_, k) => (
          <div key={k} style={{width: k === i ? 54 : 22, height: 22, borderRadius: 11, background: k <= i ? color : 'rgba(255,255,255,0.45)', border: '4px solid #000'}} />
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 50,
          top: y,
          transform: `translateX(${(1 - pop) * -700}px) rotate(-3deg)`,
          opacity: out,
          display: 'flex',
          alignItems: 'center',
          gap: 22,
        }}
      >
        <div style={{width: 150, height: 150, borderRadius: 75, background: color, border: '8px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: comicFont, fontSize: 96, color: '#000'}}>
          {i + 1}
        </div>
        <div style={{background: '#000', color, fontFamily: comicFont, fontSize: 92, padding: '10px 30px', letterSpacing: 2, border: `6px solid ${color}`}}>{name}</div>
      </div>
    </AbsoluteFill>
  );
};

const Flash: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 7], [0.85, 0], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: '#fff', opacity: o}} />;
};

const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = spring({frame: f, fps, config: {damping: 10, stiffness: 140}});
  const b = spring({frame: f - 22, fps, config: {damping: 10, stiffness: 140}});
  const c = spring({frame: f - 50, fps, config: {damping: 12, stiffness: 120}});
  return (
    <AbsoluteFill>
      <Sequence from={-60}>
        <Base />
      </Sequence>
      <AbsoluteFill style={{background: 'rgba(10,10,20,0.55)'}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: comicFont, color: '#fff'}}>
        <div style={{fontSize: 150, lineHeight: 1, transform: `scale(${a}) rotate(-4deg)`, ...stroke(16)}}>1 OFICINISTA</div>
        <div style={{fontSize: 210, lineHeight: 1.05, color: '#ffd400', transform: `scale(${b}) rotate(3deg)`, ...stroke(18)}}>10 ESTILOS</div>
        <div style={{marginTop: 60, fontSize: 80, background: '#e3262f', padding: '10px 36px', border: '7px solid #000', transform: `scale(${c})`}}>¿CUÁL ES EL MEJOR?</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const a = spring({frame: f, fps, config: {damping: 11, stiffness: 140}});
  const b = spring({frame: f - 25, fps, config: {damping: 11, stiffness: 140}});
  const pulse = 1 + 0.05 * Math.sin((f / fps) * Math.PI * 4);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #2a2f5e, #0b0d1c)', alignItems: 'center', justifyContent: 'center', fontFamily: comicFont, color: '#fff', textAlign: 'center'}}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 150px)', gap: 18, marginBottom: 70, transform: `scale(${a})`}}>
        {SEGMENTS.map((s, i) => (
          <div key={i} style={{height: 150, borderRadius: 24, background: s.color, border: '7px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 100, color: '#000'}}>
            {i + 1}
          </div>
        ))}
      </div>
      <div style={{fontSize: 120, lineHeight: 1.05, transform: `scale(${a})`, ...stroke(14)}}>
        ¿TU FAVORITO?
      </div>
      <div style={{fontSize: 74, marginTop: 20, color: '#ffd400', transform: `scale(${a})`, ...stroke(10)}}>COMENTA EL NÚMERO 👇</div>
      <div style={{marginTop: 90, fontSize: 84, background: '#e3262f', padding: '14px 46px', borderRadius: 20, border: '7px solid #000', transform: `scale(${b * pulse})`}}>
        SUSCRÍBETE · @kurio
      </div>
    </AbsoluteFill>
  );
};

export const KurioShort: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Sequence durationInFrames={INTRO}>
      <Intro />
    </Sequence>
    {SEGMENTS.map((s, i) => {
      const start = INTRO + i * SEG;
      return (
        <Sequence key={s.name} from={start} durationInFrames={SEG}>
          <Sequence from={-SEG_SKIP}>
            <s.C />
          </Sequence>
          <Label i={i} name={s.name} color={s.color} y={s.labelY} />
          <Flash />
          <Handle />
          <Sequence from={SLIP_IN_SEG - 3}>
            <Audio src={staticFile('audio/slip.mp3')} volume={0.9} />
          </Sequence>
          <Audio src={staticFile('audio/whoosh.mp3')} volume={0.55} />
        </Sequence>
      );
    })}
    <Sequence from={INTRO + SEGMENTS.length * SEG} durationInFrames={OUTRO}>
      <Outro />
      <Flash />
    </Sequence>
    <Audio
      src={staticFile('audio/music.mp3')}
      volume={(f) => interpolate(f, [0, 20, SHORT_DURATION - 40, SHORT_DURATION], [0, 0.6, 0.6, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
    />
  </AbsoluteFill>
);
