import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { LookDev } from "./LookDev";
import { FPS, HEIGHT, WIDTH } from "./data/design-tokens";
import { TOTAL_DURATION_FRAMES } from "./data/timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Film"
        component={Film}
        durationInFrames={TOTAL_DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="LookDev"
        component={LookDev}
        durationInFrames={72}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
