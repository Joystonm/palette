import { Composition } from "remotion";
import { LaunchVideo, defaultLaunchProps } from "./LaunchVideo";

export const RemotionRoot = () => (
  <>
    <Composition
      id="LaunchVideo16x9"
      component={LaunchVideo}
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={defaultLaunchProps}
    />
    <Composition
      id="LaunchVideo9x16"
      component={LaunchVideo}
      durationInFrames={900}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultLaunchProps}
    />
  </>
);
