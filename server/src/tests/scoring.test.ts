
import { calculatePredictionPoints } from '../utils/scoring';

const testCases = [
  { predicted: 12, actual: 12, expected: 10, name: 'Exact prediction' },
  { predicted: 11, actual: 12, expected: 5, name: 'Difference of 1' },
  { predicted: 10, actual: 12, expected: 3, name: 'Difference of 2' },
  { predicted: 8, actual: 12, expected: 0, name: 'Difference of 3+' }
];

let passed = 0;

for (const test of testCases) {
  const result = calculatePredictionPoints(
    test.predicted,
    test.actual
  );

  const success = result === test.expected;

  console.log(
    `${success ? 'PASS' : 'FAIL'}: ${test.name} | ` +
    `Expected: ${test.expected}, Received: ${result}`
  );

  if (success) passed++;
}

console.log(`\nResults: ${passed}/${testCases.length} tests passed.`);

if (passed !== testCases.length) {
  process.exitCode = 1;
}
