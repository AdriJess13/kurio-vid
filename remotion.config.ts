import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
// WebGL in headless Chrome (Three.js styles). 'angle' uses the GPU when present;
// pass --gl=swangle on machines without a GPU (CI / cloud containers).
Config.setChromiumOpenGlRenderer('angle');
