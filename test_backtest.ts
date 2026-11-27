import fs from 'fs';

// Read draws
const draws = fs.readFileSync('data/power645.jsonl', 'utf8')
  .trim().split('\n').map(l => JSON.parse(l))
  .sort((a, b) => b.date.localeCompare(a.date));

// Data up to Sept 13 (so before Sept 16)
const dataset = draws.filter(d => d.date <= '2026-09-13');

const jackpot = [1, 3, 10, 11, 18, 23];
const sum = jackpot.reduce((a, b) => a + b, 0);

console.log("Jackpot:", jackpot);
console.log("Sum:", sum);

// Gauss bounds (roughly)
const avgSum = 6 * 45 / 2; // ~138
// Actual average is around 138.
console.log("Expected Avg Sum:", avgSum);

// Delta
let maxDelta = 0;
let clusterCount = 0;
for (let i = 1; i < jackpot.length; i++) {
  const d = jackpot[i] - jackpot[i-1];
  if (d > maxDelta) maxDelta = d;
  if (d === 1) clusterCount++;
}
console.log("Max Delta:", maxDelta);
console.log("Cluster Count (delta=1):", clusterCount);

// Odd/Even
const odd = jackpot.filter(n => n % 2 !== 0).length;
console.log("Odd Count:", odd, "Even Count:", 6 - odd);

// High/Low
const high = jackpot.filter(n => n > 22).length;
console.log("High Count:", high, "Low Count:", 6 - high);

