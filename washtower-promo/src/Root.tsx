import {Composition} from 'remotion';
import {WashTowerPromo, TOTAL_FRAMES} from './WashTowerPromo';

export const Root = () => (
  <Composition
    id="WashTowerPromo"
    component={WashTowerPromo}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
