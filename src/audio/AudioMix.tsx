import React from "react";
import { Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { CUES, NARRATION_START_FRAME, SPEECH_WINDOWS, secToFrame } from "../data/timeline";

/**
 * Smooth speech-aware ducking over VTT spoken windows (10-frame ramp).
 */
export function getDuckedVolume(
  frame: number,
  windows: Array<{ start: number; end: number }>,
  base = 0.24,
  duck = 0.1,
  ramp = 10
): number {
  let d = 0;
  for (const w of windows) {
    if (frame >= w.start - ramp && frame <= w.end + ramp) {
      const dn = interpolate(frame, [w.start - ramp, w.start], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const up = interpolate(frame, [w.end, w.end + ramp], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      d = Math.max(d, Math.min(dn, up));
    }
  }
  return base - d * (base - duck);
}

const SONAR_PING_TIMES = [2.6, 8.2, 13.8, 19.6, 24.4, 29.0, 33.4, 37.8, 39.8];
const TRANSITION_CUT_TIMES = [16.2, 27.25, 34.65, 47.4];

export const AudioMix: React.FC = () => {
  const frame = useCurrentFrame();

  const scoreVol = getDuckedVolume(frame, SPEECH_WINDOWS, 0.27, 0.125, 10);
  const subAmbienceVol = getDuckedVolume(frame, SPEECH_WINDOWS, 0.24, 0.115, 10);
  const oceanAmbienceVol = getDuckedVolume(frame, SPEECH_WINDOWS, 0.29, 0.14, 10);

  return (
    <>
      {/* Stem 1: Indonesian Narration (dominant) */}
      <Sequence from={NARRATION_START_FRAME}>
        <Audio src={staticFile("audio/narration/narration.wav")} volume={1.0} />
      </Sequence>

      {/* Stem 4: Submarine Interior Ambience + Surface Sargasso Ocean */}
      <Sequence from={0} durationInFrames={secToFrame(49.0)}>
        <Audio src={staticFile("audio/sfx/ambience-sub.wav")} volume={subAmbienceVol} />
      </Sequence>
      <Sequence from={secToFrame(45.2)}>
        <Audio src={staticFile("audio/sfx/ambience-ocean.wav")} volume={oceanAmbienceVol} />
      </Sequence>

      {/* Stem 4b: Frame-Locked Emotional Score (includes 0.8s pre-climax dropout) */}
      <Sequence from={0}>
        <Audio src={staticFile("audio/sfx/score-film.wav")} volume={scoreVol} />
      </Sequence>

      {/* Stem 2: Hero Foley & Diegetic SFX locked to VTT & visual keyframes */}
      <Sequence from={CUES.depthCharge1} durationInFrames={secToFrame(4.8)}>
        <Audio src={staticFile("audio/sfx/sfx-depth-charge.wav")} volume={0.78} />
      </Sequence>
      <Sequence from={CUES.depthCharge2} durationInFrames={secToFrame(4.8)}>
        <Audio src={staticFile("audio/sfx/sfx-depth-charge.wav")} volume={0.72} />
      </Sequence>

      <Sequence from={CUES.t5ShieldOpen} durationInFrames={secToFrame(1.4)}>
        <Audio src={staticFile("audio/sfx/sfx-panel-latch.wav")} volume={0.62} />
      </Sequence>
      <Sequence from={CUES.t5KeyTwoTurned} durationInFrames={secToFrame(1.4)}>
        <Audio src={staticFile("audio/sfx/sfx-panel-latch.wav")} volume={0.58} />
      </Sequence>

      <Sequence from={CUES.ballastWheelGrab} durationInFrames={secToFrame(4.5)}>
        <Audio src={staticFile("audio/sfx/sfx-ballast-blow.wav")} volume={0.74} />
      </Sequence>

      {SONAR_PING_TIMES.map((sec, idx) => (
        <Sequence
          key={`ping-${idx}`}
          from={secToFrame(sec)}
          durationInFrames={secToFrame(2.2)}
        >
          <Audio
            src={staticFile("audio/sfx/sfx-sonar-ping.wav")}
            volume={0.34 + idx * 0.025}
          />
        </Sequence>
      ))}

      {/* Stem 3: J-cut / L-cut Transition Air Shifts */}
      {TRANSITION_CUT_TIMES.map((sec, idx) => (
        <Sequence
          key={`tr-${idx}`}
          from={secToFrame(sec)}
          durationInFrames={secToFrame(0.8)}
        >
          <Audio src={staticFile("audio/sfx/sfx-transition.wav")} volume={0.38} />
        </Sequence>
      ))}
    </>
  );
};
