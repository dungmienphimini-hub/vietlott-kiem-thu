import fs from 'fs';

interface Draw {
  id: string;
  date: string;
  result: number[];
}

function loadDataset(filePath: string): Draw[] {
  const lines = fs.readFileSync(filePath, 'utf8').trim().split('\n');
  return lines.filter(l => l.trim()).map(l => JSON.parse(l)).reverse(); // reverse so index 0 is oldest, index N-1 is newest (chronological)
}

function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - (k - i))) / i;
  return Math.round(c);
}

// Evaluate single draw for a Bao ticket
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
  let wonAny = false;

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
  } else { // lotto535
    const specialDrawn = draw.result[5];
    const specials = specialNumbers && specialNumbers.length > 0 ? specialNumbers : [1];
    const matchedSpecial = specials.includes(specialDrawn);
    const specialCount = specials.length;

    if (baoType === 'bao4') {
      if (m === 4) {
        if (matchedSpecial) {
          j1 += 1;
          j2 += 1 * (specialCount - 1);
          p1 += 30;
          p2 += 30 * (specialCount - 1);
        } else {
          j2 += 1 * specialCount;
          p2 += 30 * specialCount;
        }
      } else if (m === 3) {
        if (matchedSpecial) {
          p1 += 2;
          p2 += 2 * (specialCount - 1);
        } else {
          p2 += 2 * specialCount;
        }
        p3 += 29 * specialCount;
      }
    } else {
      const c5 = combinations(m, 5);
      if (c5 > 0) {
        if (matchedSpecial) {
          j1 += c5;
          j2 += c5 * (specialCount - 1);
        } else {
          j2 += c5 * specialCount;
        }
      }
      const c4 = combinations(m, 4) * combinations(N - m, 1);
      if (c4 > 0) {
        if (matchedSpecial) {
          p1 += c4;
          p2 += c4 * (specialCount - 1);
        } else {
          p2 += c4 * specialCount;
        }
      }
      p3 += combinations(m, 3) * combinations(N - m, 2) * specialCount;
      if (matchedSpecial) {
        p3 += combinations(m, 2) * combinations(N - m, 3);
      }
    }
  }

  if (j1 > 0 || j2 > 0 || p1 > 0 || p2 > 0 || p3 > 0) {
    wonAny = true;
  }
  return { j1, j2, p1, p2, p3, wonAny, m };
}

// Generate an optimized Bao based on historical window
function generateBaoNumbers(
  historyWindow: Draw[],
  product: 'power655' | 'power645' | 'lotto535',
  baoType: string,
  specialCount: number = 1
): { numbers: number[]; specials?: number[] } {
  const is535 = product === 'lotto535';
  const maxNum = product === 'power645' ? 45 : product === 'power655' ? 55 : 35;
  const countMap: Record<string, number> = {
    bao4: 4, bao5: 5, bao6: 6, bao7: 7, bao8: 8, bao9: 9, bao10: 10, bao11: 11, bao12: 12
  };
  const reqCount = countMap[baoType] || 7;

  // Gershgorin Pair Co-occurrence & Frequency
  const pairMatrix: number[][] = Array.from({ length: maxNum + 1 }, () => new Array(maxNum + 1).fill(0));
  const freq: Record<number, number> = {};
  for (let i = 1; i <= maxNum; i++) freq[i] = 0;

  const windowSlice = historyWindow.slice(-100);
  windowSlice.forEach(d => {
    const nums = d.result.slice(0, is535 ? 5 : 6);
    nums.forEach(n => { freq[n] = (freq[n] || 0) + 1; });
    for (let a = 0; a < nums.length; a++) {
      for (let b = a + 1; b < nums.length; b++) {
        pairMatrix[nums[a]][nums[b]]++;
        pairMatrix[nums[b]][nums[a]]++;
      }
    }
  });

  const sortedNums = Object.keys(freq).map(Number).sort((a, b) => freq[b] - freq[a]);
  const coldSet = new Set(sortedNums.slice(Math.floor(maxNum * 0.65)));

  // Fast greedy/Gershgorin assembly
  let candidateSet = new Set<number>();
  // 1. Pick 1 top hub
  candidateSet.add(sortedNums[0]);
  if (reqCount >= 7) candidateSet.add(sortedNums[1]);

  // 2. Add strong graph partners
  while (candidateSet.size < Math.floor(reqCount * 0.7)) {
    let bestCandidate = -1;
    let maxAffinity = -1;
    for (let i = 1; i <= maxNum; i++) {
      if (candidateSet.has(i)) continue;
      let aff = 0;
      for (const c of candidateSet) aff += pairMatrix[c][i];
      if (aff > maxAffinity) {
        maxAffinity = aff;
        bestCandidate = i;
      }
    }
    if (bestCandidate !== -1) candidateSet.add(bestCandidate);
    else break;
  }

  // 3. Add 1 cold / outlier number to break clustering
  const coldArr = Array.from(coldSet);
  if (coldArr.length > 0 && candidateSet.size < reqCount) {
    candidateSet.add(coldArr[0]);
  }

  // 4. Fill remaining from hot/warm
  for (const n of sortedNums) {
    if (candidateSet.size >= reqCount) break;
    candidateSet.add(n);
  }

  const numbers = Array.from(candidateSet).sort((a, b) => a - b);

  let specials: number[] | undefined = undefined;
  if (is535) {
    // Rank specials by momentum
    const specFreq: Record<number, number> = {};
    for (let i = 1; i <= 12; i++) specFreq[i] = 0;
    windowSlice.forEach(d => {
      const s = d.result[5];
      if (s) specFreq[s] = (specFreq[s] || 0) + 1;
    });
    const sortedSpecials = Array.from({ length: 12 }, (_, i) => i + 1).sort((a, b) => specFreq[b] - specFreq[a]);
    specials = sortedSpecials.slice(0, specialCount);
  }

  return { numbers, specials };
}

// RUN WALK-FORWARD TEST
console.log('--- BẮT ĐẦU CHẠY WALK-FORWARD OUT-OF-SAMPLE TEST ---');

interface TestConfig {
  product: 'power655' | 'power645' | 'lotto535';
  baoList: string[];
}

const configs: TestConfig[] = [
  { product: 'power645', baoList: ['bao5', 'bao7', 'bao8', 'bao9', 'bao10', 'bao12'] },
  { product: 'power655', baoList: ['bao5', 'bao7', 'bao8', 'bao9', 'bao10', 'bao12'] },
  { product: 'lotto535', baoList: ['bao4', 'bao6', 'bao7', 'bao8', 'bao9'] }
];

for (const cfg of configs) {
  const dataset = loadDataset(`data/${cfg.product}.jsonl`);
  console.log(`\n======================================================`);
  console.log(`BÁO CÁO THỰC NGHIỆM: ${cfg.product.toUpperCase()} (${dataset.length} KỲ QUAY LỊCH SỬ)`);
  console.log(`======================================================`);

  for (const bao of cfg.baoList) {
    const specialCount = cfg.product === 'lotto535' ? 2 : 1; // test with 2 specials for 5/35
    let totalDraws = 0;
    let hitAnyDraws = 0;
    let j1Total = 0;
    let j2Total = 0;
    let p1Total = 0;
    let p2Total = 0;
    let p3Total = 0;

    let matchCountSum = 0;

    // Walk-forward from index 100 to end
    for (let t = 100; t < dataset.length; t++) {
      const historyWindow = dataset.slice(0, t);
      const targetDraw = dataset[t];

      const { numbers, specials } = generateBaoNumbers(historyWindow, cfg.product, bao, specialCount);
      const res = evaluateBaoDraw(cfg.product, bao, numbers, specials, targetDraw);

      totalDraws++;
      if (res.wonAny) hitAnyDraws++;
      j1Total += res.j1;
      j2Total += res.j2;
      p1Total += res.p1;
      p2Total += res.p2;
      p3Total += res.p3;
      matchCountSum += res.m;
    }

    const hitRate = ((hitAnyDraws / totalDraws) * 100).toFixed(2);
    const avgMatch = (matchCountSum / totalDraws).toFixed(2);
    console.log(`[${bao.toUpperCase()}] ${totalDraws} kỳ test:`);
    console.log(`  - Tỷ lệ kỳ có trúng thưởng (Hit Rate): ${hitRate}% (${hitAnyDraws}/${totalDraws} kỳ)`);
    console.log(`  - Số bóng trùng trung bình/kỳ: ${avgMatch}`);
    console.log(`  - Tổng lượt trúng: JP1=${j1Total} | JP2=${j2Total} | Giải 1=${p1Total} | Giải 2=${p2Total} | Giải 3=${p3Total}`);
  }
}

