import fs from 'fs';
import readline from 'readline';

interface Draw {
  id: string;
  date: string;
  result: number[];
}

function loadDataset(filePath: string): Draw[] {
  if (!fs.existsSync(filePath)) return [];
  const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
  const dataset: Draw[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const d = JSON.parse(line);
      dataset.push(d);
    } catch {}
  }
  return dataset;
}

function combinationsCount(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let c = 1;
  for (let i = 1; i <= k; i++) {
    c = (c * (n - (k - i))) / i;
  }
  return Math.round(c);
}

const p655Data = loadDataset('data/power655.jsonl');
const p645Data = loadDataset('data/power645.jsonl');
const l535Data = loadDataset('data/lotto535.jsonl');

console.log(`Loaded dataset stats:`);
console.log(`- Power 6/55: ${p655Data.length} kỳ quay`);
console.log(`- Mega 6/45:  ${p645Data.length} kỳ quay`);
console.log(`- Lotto 5/35: ${l535Data.length} kỳ quay`);

// Let's analyze the exact hit rate distributions for different Bao types
// We will test both:
// 1. Theoretical combinatoric probability
// 2. Empirical historical performance (Simulating 100 random Bao selections vs 100 Optimized Bao selections across all historical draws)
// 3. Walk-Forward / Out-of-sample backtesting: At draw T, predict Bao based on T-100...T-1, and test on draw T!

