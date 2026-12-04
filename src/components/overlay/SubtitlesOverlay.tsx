import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/IBMPlexSans";
import { SUBTITLE_CUES } from "../../data/subtitles";

const { fontFamily: sansFamily } = loadSans("normal", {
  weights: ["600"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});

export const SubtitlesOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  const active = SUBTITLE_CUES.find((c) => sec >= c.startSec && sec <= c.endSec);
  if (!active) return null;

  const fadeIn = interpolate(sec, [active.startSec, active.startSec + 0.12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(sec, [active.endSec - 0.12, active.endSec], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 52,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          opacity,
          fontFamily: sansFamily,
          fontSize: 31,
          fontWeight: 600,
          letterSpacing: "0.015em",
          color: "#f4efe6",
          backgroundColor: "rgba(6, 10, 14, 0.72)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          padding: "10px 26px",
          borderRadius: 6,
          textShadow: "0 2px 6px rgba(0, 0, 0, 0.85)",
          maxWidth: "78%",
          textAlign: "center",
          lineHeight: 1.35,
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};
