export const CONFIG = {
  // game area (scaled to fit any screen)
    minWidth: 360, // narrowest game area (tall phones)
  maxWidth: 1100, // widest game area (very wide monitors)
  height: 800,

  // ball
  gravity: 1600, // higher = falls faster
  jumpSpeed: -560, // more negative = jumps higher
  ballSize: 64,
  ballX: 140,
  hitboxScale: 0.85, // below 1 = more forgiving collisions
  spinSpeed: 4,

  // barriers
  barrierWidth: 90,
  barrierSpeed: 200, // higher = faster game
  barrierSpacing: 300, // distance between barriers
  gapSize: 210, // bigger = easier
  gapMargin: 120, // keeps gaps away from the top and bottom
  maxGapShift: 160, // max height change between two gaps
  barrierColor: "#ff8a00",
  barrierBorder: "#b85400",
};
