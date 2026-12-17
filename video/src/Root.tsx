import {Composition} from 'remotion';
import {Promo, FPS, TOTAL} from './Promo';
export const Root = () => (
  <Composition id="Promo" component={Promo} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
);
