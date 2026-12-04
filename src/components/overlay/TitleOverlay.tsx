import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { CUES } from "../../data/timeline";

const { fontFamily: serifFamily } = loadSerif("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});
const { fontFamily: monoFamily } = loadMono("normal", {
  weights: ["400", "600"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});

export const TitleOverlay: React.FC = () => {
  const frame = useCurrentFrame();

  // Opening title & historical date stamp (frames 6..102)
  const openOpacity = interpolate(
    frame,
    [6, 24, CUES.openingTitleEnd - 18, CUES.openingTitleEnd],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Closing historical memorial card (frames 1315..1436)
  const endOpacity = interpolate(frame, [CUES.endTitleIn, CUES.endTitleIn + 24, 1435, 1440], [0, 1, 1, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle historical telemetry stamp during crisis escalation (top-left)
  const stampOpacity = interpolate(frame, [132, 160, 1120, 1146], [0, 0.65, 0.65, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Opening Film Title */}
      {openOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 54,
            left: 56,
            opacity: openOpacity,
          }}
        >
          <div
            style={{
              fontFamily: monoFamily,
              fontSize: 14,
              letterSpacing: "0.24em",
              color: "#d99d6a",
              marginBottom: 8,
              textTransform: "uppercase",
            }}
          >
            27 OKTOBER 1962 · LAUT SARGASSO
          </div>
          <div
            style={{
              fontFamily: serifFamily,
              fontSize: 48,
              fontWeight: 700,
              letterSpacing: "0.035em",
              color: "#f5efe4",
              textShadow: "0 4px 18px rgba(0, 0, 0, 0.85)",
              lineHeight: 1.04,
            }}
          >
            SATU SUARA DI BAWAH LAUT
          </div>
          <div
            style={{
              width: 110,
              height: 2,
              backgroundColor: "#d94e34",
              marginTop: 14,
            }}
          />
        </div>
      )}

      {/* Subtle Diegetic Archival Stamp */}
      {stampOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 34,
            left: 44,
            opacity: stampOpacity,
            fontFamily: monoFamily,
            fontSize: 13,
            letterSpacing: "0.18em",
            color: frame >= CUES.t5KeyTwoTurned && frame < CUES.ballastAirBlast ? "#ff6854" : "#8fb3ad",
            textShadow: "0 1px 4px rgba(0,0,0,0.8)",
          }}
        >
          KISAH NYATA · KAPAL SELAM SOVIET B-59 · KEDALAMAN 60M
        </div>
      )}

      {/* Closing Historical Dedication */}
      {endOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 64,
            right: 78,
            textAlign: "right",
            opacity: endOpacity,
          }}
        >
          <div
            style={{
              fontFamily: serifFamily,
              fontSize: 44,
              fontWeight: 600,
              color: "#eef4fa",
              letterSpacing: "0.03em",
              textShadow: "0 3px 16px rgba(0, 0, 0, 0.9)",
            }}
          >
            Vasili Aleksandrovich Arkhipov
          </div>
          <div
            style={{
              fontFamily: monoFamily,
              fontSize: 15,
              letterSpacing: "0.2em",
              color: "#9bc1e2",
              marginTop: 8,
            }}
          >
            1926 – 1998 · KEPALA STAF BRIGADE KAPAL SELAM KE-69
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
