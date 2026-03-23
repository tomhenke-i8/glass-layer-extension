import { Composition } from "remotion";
import { MainVideo } from "./MainVideo";

// 8 slides × 140 frames + 120 intro - (9 transitions × 24 overlap) = 120 + 1120 - 216 = 1024
export const RemotionRoot = () => (
  <Composition
    id="main"
    component={MainVideo}
    durationInFrames={1024}
    fps={30}
    width={1920}
    height={1080}
  />
);
