import React from 'react';
import {Composition, Folder} from 'remotion';
import {DURATION, FPS, HEIGHT, WIDTH} from './shared/constants';
import {Base} from './styles/Base';
import {PS2} from './styles/PS2';
import {PixelArt} from './styles/PixelArt';
import {ChalkBoard} from './styles/ChalkBoard';
import {GlowSketch} from './styles/GlowSketch';
import {MinimalLine} from './styles/MinimalLine';
import {ComicArt} from './styles/ComicArt';
import {FlatVector} from './styles/FlatVector';
import {CGIMotion} from './styles/CGIMotion';
import {LegoStyle} from './styles/LegoStyle';
import {Explainer3D} from './styles/Explainer3D';
import {KurioShort, SHORT_DURATION} from './Compilation';

const STYLES: {id: string; component: React.FC}[] = [
  {id: '00-Base', component: Base},
  {id: '01-PixelArt', component: PixelArt},
  {id: '02-ChalkBoard', component: ChalkBoard},
  {id: '03-GlowSketch', component: GlowSketch},
  {id: '04-PS2', component: PS2},
  {id: '05-ComicArt', component: ComicArt},
  {id: '06-FlatVector', component: FlatVector},
  {id: '07-MinimalLine', component: MinimalLine},
  {id: '08-CGIMotion', component: CGIMotion},
  {id: '09-LegoStyle', component: LegoStyle},
  {id: '10-Explainer3D', component: Explainer3D},
];

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="KurioShort" component={KurioShort} durationInFrames={SHORT_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Folder name="OfficeWalk">
      {STYLES.map((s) => (
        <Composition key={s.id} id={s.id} component={s.component} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
      ))}
    </Folder>
  </>
);
