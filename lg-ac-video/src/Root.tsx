import { Composition } from "remotion";
import { LGAircond, TOTAL_FRAMES } from "./Composition";
import { ShiroVideo, SHIRO_FRAMES } from "./Shiro";

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Composition
      id="ShiroLG"
      component={ShiroVideo}
      durationInFrames={SHIRO_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="LGAircond"
      component={LGAircond}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    </>
  );
};
