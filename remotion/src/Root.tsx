import { Composition } from "remotion";
import { MainVideo } from "./MainVideo";

// 120 intro + 110 response + 8×180 slides = 1670
// 9 transitions × 24 overlap = 216
// Total = 1454 frames (~48.5s at 30fps)
export const RemotionRoot = () => (
  <Composition
    id="main"
    component={MainVideo}
    durationInFrames={1454}
    fps={30}
    width={1920}
    height={1080}
  />
);
