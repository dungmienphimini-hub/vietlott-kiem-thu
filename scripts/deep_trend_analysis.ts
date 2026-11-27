import fs from 'fs';

interface Draw {
  id: string;
  date: string;
  numbers: number[];
  special?: number;
}

function loadDataset(filePath: string, mainCount: number): Draw[] {
  if (!fs.existsSync(filePath)) return [];
  const lines = fs.readFileSync(filePath, 'utf-8').split('\n').filter(Boolean);
  const draws: Draw[] = [];
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line);
      const res = parsed.result;
      if (Array.isArray(res) && res.length >= mainCount) {
        draws.push({
          id: parsed.id,
          date: parsed.date,
          numbers: res.slice(0, mainCount).sort((a: number, b: number) => a - b),
          special: res.length > mainCount ? res[mainCount] : undefined
        });
      }
    } catch (e) {
      // ignore
    }
  }
  return draws.reverse(); // chronological order from oldest to newest if file is descending
}

function analyzeProduct(productName: string, filePath: string, maxBall: number, k: number) {
  let draws = loadDataset(filePath, k);
  if (draws.length === 0) return;

  // Verify chronological order (check id or date)
  if (draws.length > 1 && draws[0].id > draws[draws.length - 1].id) {
    draws = draws.reverse();
  }

  console.log(`\n======================================================`);
  console.log(`PHÂN TÍCH CHUYÊN SÂU TẬP DỮ LIỆU: ${productName} (${draws.length} kỳ quay thực tế)`);
  console.log(`Quy cách: Chọn ${k} trong ${maxBall} số. Kỳ bắt đầu: ${draws[0].date} (#${draws[0].id}) -> Kỳ gần nhất: ${draws[draws.length - 1].date} (#${draws[draws.length - 1].id})`);
  console.log(`======================================================`);

  const midBall = maxBall / 2;
  const theoreticalMeanSum = k * (maxBall + 1) / 2;
  // Variance of sum of k numbers without replacement from N:
  // Var = k * (N+1) * (N-k) / 12
  const theoreticalVarSum = (k * (maxBall + 1) * (maxBall - k)) / 12;
  const theoreticalStdSum = Math.sqrt(theoreticalVarSum);

  console.log(`- Kỳ vọng lý thuyết Gauss (Tổng): μ = ${theoreticalMeanSum.toFixed(1)}, σ = ${theoreticalStdSum.toFixed(1)}`);

  // Phân loại các xu hướng (Regimes) cho từng kỳ:
  // 1. Phân loại theo TỔNG (Sum Regimes):
  //    - 'LOW_SKEW' (Tổng < μ - 1.25σ)
  //    - 'BALANCED_GAUSS' (μ - 1.25σ <= Tổng <= μ + 1.25σ)
  //    - 'HIGH_SKEW' (Tổng > μ + 1.25σ)
  // 2. Phân loại theo CƠ CẤU VÙNG (Tài/Xỉu - High/Low):
  //    - 'LOW_DOMINANT' (>= 4 số thấp <= midBall)
  //    - 'HL_BALANCED' (3 thấp - 3 cao)
  //    - 'HIGH_DOMINANT' (>= 4 số cao > midBall)
  // 3. Phân loại theo MẬT ĐỘ / CỤM (Clustering / Density):
  //    - 'DENSE_CLUSTER' (Có ít nhất 1 cặp 3 số liên tiếp hoặc 2 cặp liền kề hoặc biên độ range < 25)
  //    - 'MODERATE_CLUSTER' (Có 1 cặp liên tiếp)
  //    - 'WIDE_DISPERSED' (Không có số liền kề nào, phân tán rộng)
  // 4. Phân loại theo CHẴN / LẺ (Parity):
  //    - 'EVEN_HEAVY' (>= 5 chẵn)
  //    - 'BALANCED_PARITY' (3L-3C hoặc 4L-2C, 2L-4C)
  //    - 'ODD_HEAVY' (>= 5 lẻ)

  const sumStats: number[] = [];
  const sumRegimes: string[] = [];
  const hlRegimes: string[] = [];
  const clusterRegimes: string[] = [];
  const parityRegimes: string[] = [];

  for (let i = 0; i < draws.length; i++) {
    const nums = draws[i].numbers;
    const sum = nums.reduce((a, b) => a + b, 0);
    sumStats.push(sum);

    // Sum regime
    if (sum < theoreticalMeanSum - 1.25 * theoreticalStdSum) {
      sumRegimes.push('Cực Đoan Đáy Thấp (Low-Skew)');
    } else if (sum > theoreticalMeanSum + 1.25 * theoreticalStdSum) {
      sumRegimes.push('Cực Đoan Đuôi Cao (High-Skew)');
    } else {
      sumRegimes.push('Cân Bằng Chuẩn Gauss (Balanced)');
    }

    // HL regime
    const lowCount = nums.filter(x => x <= midBall).length;
    if (lowCount >= 5) {
      hlRegimes.push('Xỉu Cực Đoan (>=5 số Thấp)');
    } else if (lowCount === 4) {
      hlRegimes.push('Thiên Thấp (4 Thấp - 2 Cao)');
    } else if (lowCount === 3) {
      hlRegimes.push('Cân Bằng Tuyệt Đối (3 Thấp - 3 Cao)');
    } else if (lowCount === 2) {
      hlRegimes.push('Thiên Cao (2 Thấp - 4 Cao)');
    } else {
      hlRegimes.push('Tài Cực Đoan (>=5 số Cao)');
    }

    // Clustering regime
    let consecutivePairs = 0;
    let consecutiveTriplets = 0;
    for (let j = 0; j < nums.length - 1; j++) {
      if (nums[j + 1] === nums[j] + 1) {
        consecutivePairs++;
        if (j < nums.length - 2 && nums[j + 2] === nums[j] + 2) {
          consecutiveTriplets++;
        }
      }
    }
    const range = nums[nums.length - 1] - nums[0];
    if (consecutiveTriplets > 0 || consecutivePairs >= 2 || (range <= 24)) {
      clusterRegimes.push('Bó Cụm Dày Đặc (Dense Cluster)');
    } else if (consecutivePairs === 1) {
      clusterRegimes.push('Cụm Đôi Đơn Tuyến (Single Pair)');
    } else {
      clusterRegimes.push('Phân Tán Rộng (Wide Dispersed)');
    }

    // Parity
    const oddCount = nums.filter(x => x % 2 !== 0).length;
    if (oddCount >= 5) {
      parityRegimes.push('Cực Lẻ (5-6 Lẻ)');
    } else if (oddCount <= 1) {
      parityRegimes.push('Cực Chẵn (5-6 Chẵn)');
    } else {
      parityRegimes.push('Hài Hòa Chẵn Lẻ (2-4 Lẻ)');
    }
  }

  // Hàm tính Run Length (Độ kéo dài liên tục) và Recurrence (Chu kỳ lặp lại)
  function analyzeStreaksAndCycles(regimes: string[]) {
    const counts: Record<string, number> = {};
    const streaks: Record<string, number[]> = {};
    const gaps: Record<string, number[]> = {};
    const lastSeen: Record<string, number> = {};

    let currentRegime = regimes[0];
    let currentStreak = 1;

    counts[currentRegime] = 1;
    streaks[currentRegime] = [];
    gaps[currentRegime] = [];
    lastSeen[currentRegime] = 0;

    for (let i = 1; i < regimes.length; i++) {
      const reg = regimes[i];
      counts[reg] = (counts[reg] || 0) + 1;
      if (!streaks[reg]) streaks[reg] = [];
      if (!gaps[reg]) gaps[reg] = [];

      if (lastSeen[reg] !== undefined) {
        gaps[reg].push(i - lastSeen[reg]);
      }
      lastSeen[reg] = i;

      if (reg === currentRegime) {
        currentStreak++;
      } else {
        streaks[currentRegime].push(currentStreak);
        currentRegime = reg;
        currentStreak = 1;
      }
    }
    streaks[currentRegime].push(currentStreak);

    // Tính ma trận chuyển tiếp (Transition Matrix)
    const transitions: Record<string, Record<string, number>> = {};
    for (let i = 0; i < regimes.length - 1; i++) {
      const from = regimes[i];
      const to = regimes[i + 1];
      if (!transitions[from]) transitions[from] = {};
      transitions[from][to] = (transitions[from][to] || 0) + 1;
    }

    return { counts, streaks, gaps, transitions, total: regimes.length };
  }

  // 1. Phân tích Xu hướng Tổng
  const sumAnalysis = analyzeStreaksAndCycles(sumRegimes);
  console.log(`\n### 1. PHÂN TÍCH XU HƯỚNG TỔNG (SUM & MEAN REGIMES)`);
  for (const [name, cnt] of Object.entries(sumAnalysis.counts)) {
    const pct = ((cnt / sumAnalysis.total) * 100).toFixed(1);
    const stList = sumAnalysis.streaks[name] || [];
    const avgStreak = stList.length ? (stList.reduce((a, b) => a + b, 0) / stList.length).toFixed(2) : '0';
    const maxStreak = stList.length ? Math.max(...stList) : 0;
    const gpList = sumAnalysis.gaps[name] || [];
    const avgGap = gpList.length ? (gpList.reduce((a, b) => a + b, 0) / gpList.length).toFixed(2) : '0';
    console.log(`- **${name}**:`);
    console.log(`  + Tần suất lịch sử: ${cnt}/${sumAnalysis.total} kỳ (${pct}%)`);
    console.log(`  + Độ kéo dài trung bình liên tục: ${avgStreak} kỳ (Kỷ lục dài nhất: ${maxStreak} kỳ liên tiếp)`);
    console.log(`  + Chu kỳ lặp lại trung bình (cách bao nhiêu kỳ xuất hiện lại): ${avgGap} kỳ`);
  }

  console.log(`\n* Ma Trận Chuyển Dịch Xu Hướng Tổng (Transition Matrix):`);
  for (const [from, toMap] of Object.entries(sumAnalysis.transitions)) {
    const totalFrom = Object.values(toMap).reduce((a, b) => a + b, 0);
    const transStr = Object.entries(toMap)
      .map(([to, count]) => `${to}: ${((count / totalFrom) * 100).toFixed(1)}%`)
      .join(' | ');
    console.log(`  * Từ [${from}] -> Tiếp theo: ${transStr}`);
  }

  // 2. Phân tích Xu hướng Mật Độ / Bó Cụm
  const clusterAnalysis = analyzeStreaksAndCycles(clusterRegimes);
  console.log(`\n### 2. PHÂN TÍCH XU HƯỚNG MẬT ĐỘ / BÓ CỤM (CLUSTERING & DISPERSION REGIMES)`);
  for (const [name, cnt] of Object.entries(clusterAnalysis.counts)) {
    const pct = ((cnt / clusterAnalysis.total) * 100).toFixed(1);
    const stList = clusterAnalysis.streaks[name] || [];
    const avgStreak = stList.length ? (stList.reduce((a, b) => a + b, 0) / stList.length).toFixed(2) : '0';
    const maxStreak = stList.length ? Math.max(...stList) : 0;
    const gpList = clusterAnalysis.gaps[name] || [];
    const avgGap = gpList.length ? (gpList.reduce((a, b) => a + b, 0) / gpList.length).toFixed(2) : '0';
    console.log(`- **${name}**:`);
    console.log(`  + Tần suất lịch sử: ${cnt}/${clusterAnalysis.total} kỳ (${pct}%)`);
    console.log(`  + Độ kéo dài liên tục: ${avgStreak} kỳ (Dài nhất: ${maxStreak} kỳ)`);
    console.log(`  + Chu kỳ lặp lại: ${avgGap} kỳ`);
  }

  console.log(`\n* Ma Trận Chuyển Dịch Mật Độ:`);
  for (const [from, toMap] of Object.entries(clusterAnalysis.transitions)) {
    const totalFrom = Object.values(toMap).reduce((a, b) => a + b, 0);
    const transStr = Object.entries(toMap)
      .map(([to, count]) => `${to}: ${((count / totalFrom) * 100).toFixed(1)}%`)
      .join(' | ');
    console.log(`  * Từ [${from}] -> Tiếp theo: ${transStr}`);
  }

  // 3. Phân tích Dấu Hiệu Chuyển Dịch Cực Trị (Threshold & Mean Reversion Signals)
  console.log(`\n### 3. DẤU HIỆU DỰ BÁO ĐẢO CHIỀU (REVERSAL & REGIME SHIFT SIGNALS)`);
  // Tính xác suất đảo chiều sau chuỗi K kỳ liên tiếp ở cùng xu hướng
  // Ví dụ: Sau khi Tổng rơi vào Low-Skew liên tiếp 1 kỳ, 2 kỳ, 3 kỳ... xác suất kỳ sau bật về Gauss hoặc High là bao nhiêu?
  function calculateReversalProbability(regimes: string[], targetRegime: string) {
    let streak1Count = 0, streak1Reversed = 0;
    let streak2Count = 0, streak2Reversed = 0;
    let streak3Count = 0, streak3Reversed = 0;

    let curStreak = 0;
    for (let i = 0; i < regimes.length - 1; i++) {
      if (regimes[i] === targetRegime) {
        curStreak++;
        if (curStreak === 1) {
          streak1Count++;
          if (regimes[i + 1] !== targetRegime) streak1Reversed++;
        } else if (curStreak === 2) {
          streak2Count++;
          if (regimes[i + 1] !== targetRegime) streak2Reversed++;
        } else if (curStreak >= 3) {
          streak3Count++;
          if (regimes[i + 1] !== targetRegime) streak3Reversed++;
        }
      } else {
        curStreak = 0;
      }
    }
    return {
      streak1: streak1Count ? ((streak1Reversed / streak1Count) * 100).toFixed(1) : 'N/A',
      streak2: streak2Count ? ((streak2Reversed / streak2Count) * 100).toFixed(1) : 'N/A',
      streak3: streak3Count ? ((streak3Reversed / streak3Count) * 100).toFixed(1) : 'N/A',
    };
  }

  const lowReversal = calculateReversalProbability(sumRegimes, 'Cực Đoan Đáy Thấp (Low-Skew)');
  const highReversal = calculateReversalProbability(sumRegimes, 'Cực Đoan Đuôi Cao (High-Skew)');
  const denseReversal = calculateReversalProbability(clusterRegimes, 'Bó Cụm Dày Đặc (Dense Cluster)');

  console.log(`- Sau 1 kỳ xuất hiện Low-Skew: Xác suất kỳ tiếp theo ĐẢO CHIỀU là ${lowReversal.streak1}% (Sau 2 kỳ liên tiếp: ${lowReversal.streak2}%, Sau >=3 kỳ: ${lowReversal.streak3}%)`);
  console.log(`- Sau 1 kỳ xuất hiện High-Skew: Xác suất kỳ tiếp theo ĐẢO CHIỀU là ${highReversal.streak1}% (Sau 2 kỳ liên tiếp: ${highReversal.streak2}%, Sau >=3 kỳ: ${highReversal.streak3}%)`);
  console.log(`- Sau 1 kỳ Bó Cụm Dày Đặc: Xác suất kỳ tiếp theo BUNG PHÂN TÁN là ${denseReversal.streak1}% (Sau 2 kỳ liên tiếp: ${denseReversal.streak2}%)`);

  // Phân tích ngưỡng Tổng cực trị (Extreme Sum Cutoffs)
  const sortedSums = [...sumStats].sort((a, b) => a - b);
  const p1 = sortedSums[Math.floor(sortedSums.length * 0.01)];
  const p5 = sortedSums[Math.floor(sortedSums.length * 0.05)];
  const p10 = sortedSums[Math.floor(sortedSums.length * 0.10)];
  const p50 = sortedSums[Math.floor(sortedSums.length * 0.50)];
  const p90 = sortedSums[Math.floor(sortedSums.length * 0.90)];
  const p95 = sortedSums[Math.floor(sortedSums.length * 0.95)];
  const p99 = sortedSums[Math.floor(sortedSums.length * 0.99)];

  console.log(`\n- Các mốc Phân Vị Tổng Thực Tế (Empirical Percentiles):`);
  console.log(`  + P1 (Cực tiểu 1%): Tổng <= ${p1}`);
  console.log(`  + P5 (Biên dưới dải Gauss 90% tin cậy): Tổng <= ${p5}`);
  console.log(`  + P10 (Bắt đầu dải đáy lệch): Tổng <= ${p10}`);
  console.log(`  + P50 (Trung vị thực tế): Tổng = ${p50}`);
  console.log(`  + P90 (Bắt đầu dải đỉnh lệch): Tổng >= ${p90}`);
  console.log(`  + P95 (Biên trên dải Gauss 90% tin cậy): Tổng >= ${p95}`);
  console.log(`  + P99 (Cực đại 1%): Tổng >= ${p99}`);

  // Khảo sát Mean Reversion: Khi Tổng < P5 hoặc > P95 thì kỳ tiếp theo biến thiên bao nhiêu điểm?
  let sumJumpsLow: number[] = [];
  let sumJumpsHigh: number[] = [];
  for (let i = 0; i < draws.length - 1; i++) {
    const sCur = sumStats[i];
    const sNext = sumStats[i + 1];
    if (sCur <= p5) {
      sumJumpsLow.push(sNext - sCur);
    } else if (sCur >= p95) {
      sumJumpsHigh.push(sNext - sCur);
    }
  }
  const avgJumpLow = sumJumpsLow.reduce((a, b) => a + b, 0) / (sumJumpsLow.length || 1);
  const avgJumpHigh = sumJumpsHigh.reduce((a, b) => a + b, 0) / (sumJumpsHigh.length || 1);
  console.log(`\n- Hiệu Ứng Bật Nảy Hồi Quy Trung Bình (Mean Reversion Bounce Amplitude):`);
  console.log(`  + Khi kỳ hiện tại Tổng <= ${p5} (Đáy sâu): Trung bình kỳ kế tiếp Tổng TĂNG VỌT +${avgJumpLow.toFixed(1)} điểm (Tỷ lệ tăng: ${((sumJumpsLow.filter(x => x > 0).length / sumJumpsLow.length) * 100).toFixed(1)}%)`);
  console.log(`  + Khi kỳ hiện tại Tổng >= ${p95} (Đỉnh cao): Trung bình kỳ kế tiếp Tổng GIẢM MẠNH ${avgJumpHigh.toFixed(1)} điểm (Tỷ lệ giảm: ${((sumJumpsHigh.filter(x => x < 0).length / sumJumpsHigh.length) * 100).toFixed(1)}%)`);

  // Phân tích Động lượng Kế thừa (Repetition / Neighbor Ball Dynamics)
  let repeatCountTotal = 0;
  let neighborCountTotal = 0;
  const repeatDist: Record<number, number> = {};
  for (let i = 0; i < draws.length - 1; i++) {
    const cur = new Set(draws[i].numbers);
    const next = draws[i + 1].numbers;
    const repeats = next.filter(x => cur.has(x)).length;
    repeatDist[repeats] = (repeatDist[repeats] || 0) + 1;
    repeatCountTotal += repeats;

    const neighbors = new Set<number>();
    for (const x of draws[i].numbers) {
      if (x > 1) neighbors.add(x - 1);
      if (x < maxBall) neighbors.add(x + 1);
    }
    const neighHits = next.filter(x => neighbors.has(x) && !cur.has(x)).length;
    neighborCountTotal += neighHits;
  }
  console.log(`\n### 4. ĐỘNG LƯỢNG KẾ THỪA GIỮA 2 KỲ LIÊN TIẾP`);
  console.log(`- Trung bình mỗi kỳ rơi lại: ${(repeatCountTotal / (draws.length - 1)).toFixed(2)} số từ kỳ trước`);
  for (let r = 0; r <= k; r++) {
    if (repeatDist[r]) {
      console.log(`  + ${r} số lặp lại: ${repeatDist[r]} kỳ (${((repeatDist[r] / (draws.length - 1)) * 100).toFixed(1)}%)`);
    }
  }
  console.log(`- Trung bình mỗi kỳ có: ${(neighborCountTotal / (draws.length - 1)).toFixed(2)} số là bóng kề cận (±1) của kỳ trước (Chiếm ~${((neighborCountTotal / (draws.length - 1) / k) * 100).toFixed(1)}% dàn số)`);
}

console.log('CHẠY TOÀN BỘ PHÂN TÍCH LỊCH SỬ VIETLOTT');
analyzeProduct('Power 6/55', './data/power655.jsonl', 55, 6);
analyzeProduct('Mega 6/45', './data/power645.jsonl', 45, 6);
