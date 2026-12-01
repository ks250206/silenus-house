// Both landings meet the farcaster planes at the same elevation as the adjoining floor.
export const libraryStairs = { start: -5.25, run: 0.44, rise: 0.17, steps: 7 };
export function libraryFloorHeight(z: number) {
  const { start, run, rise, steps } = libraryStairs;
  return Math.min(steps, Math.max(0, (z - start) / run)) * rise;
}
