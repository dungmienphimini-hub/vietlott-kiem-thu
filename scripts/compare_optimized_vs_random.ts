import fs from 'fs';

interface Draw {
  id: string;
  date: string;
  result: number[];
}

function loadDataset(filePath: string): Draw[] {
  const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
  return lines.filter(l => l.trim()).map(l => JSON.parse(l)).reverse();
}

function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - (k - i))) / i;
  return Math.round(c);
}

function evaluateBaoDraw(
  product: 'power655' | 'power645' | 'lotto535',
  baoType: string,
  numbers: number[],
  specialNumbers: number[] | undefined,
  draw: Draw
) {
  const is535 = product === 'lotto535';
  const mainCount = is535 ? 5 : 6;
  const universe = product === 'power645' ? 45 : product === 'power655' ? 55 : 35;
  const N = numbers.length;
  const drawMain = draw.result.slice(0, mainCount);
  const drawMainSet = new Set(drawMain);
  const matched = numbers.filter(n => drawMainSet.has(n));
  const m = matched.length;

  let j1 = 0, j2 = 0, p1 = 0, p2 = 0, p3 = 0;
  if (product === 'power645') {
    if (baoType === 'bao5') {
      if (m === 5) { j1 += 1; p1 += (universe - 6); }
      else if (m === 4) { p1 += 2; p2 += (universe - 7); }
      else if (m === 3) { p2 += 3; p3 += (universe - 8); }
      else if (m === 2) { p3 += 4; }
    } else {
      j1 = combinations(m, 6);
      p1 = combinations(m, 5) * combinations(N - m, 1);
      p2 = combinations(m, 4) * combinations(N - m, 2);
      p3 = combinations(m, 3) * combinations(N - m, 3);
    }
  } else if (product === 'power655') {
    const bonus = draw.result[6];
    const userHasBonus = numbers.includes(bonus);
    if (baoType === 'bao5') {
      if (m === 5) {
        j1 += 1;
        if (userHasBonus) { j2 += 1; p1 += (universe - 7); }
        else { p1 += (universe - 6); }
      } else if (m === 4) {
        p1 += 2;
        p2 += (universe - 7);
      } else if (m === 3) {
        p2 += 3;
        p3 += (universe - 8);
      } else if (m === 2) {
        p3 += 4;
      }
    } else {
      j1 = combinations(m, 6);
      const c5 = combinations(m, 5);
      if (userHasBonus && c5 > 0) {
        j2 = c5 * 1;
        p1 = c5 * Math.max(0, N - m - 1);
      } else {
        p1 = c5 * (N - m);
      }
      p2 = combinations(m, 4) * combinations(N - m, 2);
      p3 = combinations(m, 3) * combinations(N - m, 3);
    }
  } else {
    const specialDrawn = draw.result[5];
    const specials = specialNumbers && specialNumbers.length > 0 ? specialNumbers : [1];
    const matchedSpecial = specials.includes(specialDrawn);
    const specialCount = specials.length;
    const c5 = combinations(m, 5);
    if (c5 > 0) {
      if (matchedSpecial) { j1 += c5; j2 += c5 * (specialCount - 1); }
      else { j2 += c5 * specialCount; }
    }
    const c4 = combinations(m, 4) * combinations(N - m, 1);
    if (c4 > 0) {
      if (matchedSpecial) { p1 += c4; p2 += c4 * (specialCount - 1); }
      else { p2 += c4 * specialCount; }
    }
    p3 += combinations(m, 3) * combinations(N - m, 2) * specialCount;
    if (matchedSpecial) p3 += combinations(m, 2) * combinations(N - m, 3);
  }

  const wonAny = (j1 > 0 || j2 > 0 || p1 > 0 || p2 > 0 || p3 > 0);
  return { wonAny, m };
}

// Compare for Power 6/55 Bao 8 and Mega 6/45 Bao 8 and Lotto 5/35 Bao 7
const products: ('power645' | 'power655' | 'lotto535')[] = ['power645', 'power655', 'lotto535'];

for (const prod of products) {
  const dataset = loadDataset(`data/${prod}.jsonl`);
  const maxNum = prod === 'power645' ? 45 : prod === 'power655' ? 55 : 35;
  const bao = prod === 'lotto535' ? 'bao7' : 'bao8';
  const reqCount = prod === 'lotto535' ? 7 : 8;

  // Run 50 random simulations over last 500 draws
  const testWindow = dataset.slice(-500);
  let randHitRateSum = 0;
  let randAvgMatchSum = 0;
  const SIMS = 30;

  for (let s = 0; s < SIMS; s++) {
    const pool = Array.from({ length: maxNum }, (_, i) => i + 1);
    const chosen: number[] = [];
    for (let i = 0; i < reqCount; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool[idx]);
      pool.splice(idx, 1);
    }
    chosen.sort((a, b) => a - b);
    const specials = prod === 'lotto535' ? [Math.floor(Math.random() * 12) + 1] : undefined;

    let hits = 0;
    let matchSum = 0;
    for (const d of testWindow) {
      const res = evaluateBaoDraw(prod, bao, chosen, specials, d);
      if (res.wonAny) hits++;
      matchSum += res.m;
    }
    randHitRateSum += (hits / testWindow.length) * 100;
    randAvgMatchSum += matchSum / testWindow.length;
  }

  const avgRandHitRate = (randHitRateSum / SIMS).toFixed(2);
  const avgRandMatch = (randAvgMatchSum / SIMS).toFixed(2);

  console.log(`[${prod.toUpperCase()} - ${bao.toUpperCase()}]`);
  console.log(`  > Random Pick (500 kỳ gần nhất): Hit Rate = ${avgRandHitRate}%, Bóng trùng TB = ${avgRandMatch}`);
}
