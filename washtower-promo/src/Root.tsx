import {Composition} from 'remotion';
import {WashTowerPromo, TOTAL_FRAMES} from './WashTowerPromo';
import {ReelStyle, REEL_FRAMES} from './ReelStyle';

export const Root = () => (
  <>
  <Composition id="WashTowerReel" component={ReelStyle} durationInFrames={REEL_FRAMES} fps={30} width={1080} height={1920} />
  <Composition
    id="WashTowerPromo"
    component={WashTowerPromo}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
  </>
);
