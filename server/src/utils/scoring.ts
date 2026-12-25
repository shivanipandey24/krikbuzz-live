export function calculatePredictionPoints(
  predictedRuns: number,
  actualRuns: number
): number {
  const difference = Math.abs(predictedRuns - actualRuns);

  if (difference === 0) return 10;
  if (difference === 1) return 5;
  if (difference === 2) return 3;

  return 0;
}