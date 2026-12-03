import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Fonts are bundled locally (public/fonts, from @fontsource, SIL OFL) so renders
// never depend on the network. loadFont() delays rendering until they are ready.
export const pixelFont = '"Press Start 2P", monospace';
export const chalkFont = '"Gochi Hand", cursive';
export const comicFont = 'Bangers, Impact, sans-serif';

loadFont({family: 'Press Start 2P', url: staticFile('fonts/PressStart2P.woff2')});
loadFont({family: 'Gochi Hand', url: staticFile('fonts/GochiHand.woff2')});
loadFont({family: 'Bangers', url: staticFile('fonts/Bangers.woff2')});
