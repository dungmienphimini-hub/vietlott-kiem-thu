import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf8');

const newFunc = `
function generateOptimizedBaoNumbers(
  dataset: Draw[],
  product: string,
  baoType: string,
  specialNumber?: number
) {
  const is535 = product === "lotto535";
  const maxNum = product === "power645" ? 45 : product === "power655" ? 55 : 35;

  let reqCount = 7;
  if (baoType === "bao4") reqCount = 4;
  else if (baoType === "bao5") reqCount = 5;
  else if (baoType === "bao7") reqCount = 7;
  else if (baoType === "bao8") reqCount = 8;
  else if (baoType === "bao9") reqCount = 9;
  else if (baoType === "bao10") reqCount = 10;
  else if (baoType === "bao11") reqCount = 11;
  else if (baoType === "bao12") reqCount = 12;
  else if (baoType === "bao13") reqCount = 13;
  else if (baoType === "bao14") reqCount = 14;
  else if (baoType === "bao15") reqCount = 15;
  else if (baoType === "bao18") reqCount = 18;

  // 1. GERSHGORIN GRAPH CONSTRUCTION (Co-occurrence Network)
  const pairMatrix = Array.from({ length: maxNum + 1 }, () => new Array(maxNum + 1).fill(0));
  const freqMap: Record<number, number> = {};
  for (let i = 1; i <= maxNum; i++) freqMap[i] = 0;

  dataset.slice(0, 100).forEach(d => { // Use recent 100 draws for spatial graph
    const nums = d.result.slice(0, is535 ? 5 : 6);
    nums.forEach(n => { if (freqMap[n] !== undefined) freqMap[n]++; });
    for(let a=0; a<nums.length; a++){
      for(let b=a+1; b<nums.length; b++){
        pairMatrix[nums[a]][nums[b]]++;
        pairMatrix[nums[b]][nums[a]]++;
      }
    }
  });

  const sortedByFreq = Object.keys(freqMap).map(Number).sort((a, b) => freqMap[b] - freqMap[a]);
  const hotSet = new Set(sortedByFreq.slice(0, Math.floor(maxNum * 0.35)));
  const coldSet = new Set(sortedByFreq.slice(Math.floor(maxNum * 0.65)));

  let bestCandidate: number[] = [];
  let bestScore = -1;
  let bestBreakdown: any = {};

  const midPoint = Math.floor(maxNum / 2);

  // Instead of pure random, we build structured candidates
  for (let iter = 0; iter < 1000; iter++) {
    const candidateSet = new Set<number>();
    
    // Step 1: Pick 1-2 Core Hubs (High Frequency nodes)
    const coreCount = Math.min(2, Math.floor(reqCount / 3));
    while(candidateSet.size < coreCount) {
       candidateSet.add(sortedByFreq[Math.floor(Math.random() * 10)]); // From top 10
    }

    // Step 2: Traverse Gershgorin Edges (Add strong pairs)
    const currentCores = Array.from(candidateSet);
    for (const core of currentCores) {
       let bestPartner = -1;
       let maxAffinity = -1;
       for(let n=1; n<=maxNum; n++) {
          if (!candidateSet.has(n) && pairMatrix[core][n] > maxAffinity) {
             maxAffinity = pairMatrix[core][n];
             bestPartner = n;
          }
       }
       if (bestPartner !== -1 && candidateSet.size < Math.floor(reqCount * 0.6)) {
          candidateSet.add(bestPartner);
       }
    }

    // Step 3: Add Outliers (Gan/Cold numbers) to trap chaos
    const outlierCount = Math.floor(reqCount * 0.2); // ~20% cold numbers
    const coldArray = Array.from(coldSet);
    let addedOutliers = 0;
    while(addedOutliers < outlierCount && candidateSet.size < reqCount && coldArray.length > 0) {
       const coldNum = coldArray[Math.floor(Math.random() * coldArray.length)];
       if (!candidateSet.has(coldNum)) {
         candidateSet.add(coldNum);
         addedOutliers++;
       }
    }

    // Step 4: Fill remaining with random for entropy
    while (candidateSet.size < reqCount) {
      candidateSet.add(Math.floor(Math.random() * maxNum) + 1);
    }

    const candidate = Array.from(candidateSet).sort((a, b) => a - b);
    let score = 100;

    // 1. Spatial Coverage (Gershgorin Density)
    let internalEdges = 0;
    for(let a=0; a<candidate.length; a++){
      for(let b=a+1; b<candidate.length; b++){
         internalEdges += pairMatrix[candidate[a]][candidate[b]];
      }
    }
    score += (internalEdges / (reqCount * reqCount)) * 50;

    // 2. Delta Analysis
    const deltas: number[] = [];
    let consecutiveCount = 1;
    let maxConsecutive = 1;
    for (let i = 0; i < candidate.length - 1; i++) {
      const d = candidate[i + 1] - candidate[i];
      deltas.push(d);
      if (d === 1) {
        consecutiveCount++;
        if (consecutiveCount > maxConsecutive) maxConsecutive = consecutiveCount;
      } else {
        consecutiveCount = 1;
      }
    }

    const deltaAvg = deltas.length > 0 ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 0;

    if (maxConsecutive > 3) score -= 25;
    else if (maxConsecutive === 3) score -= 10;

    const maxDelta = deltas.length > 0 ? Math.max(...deltas) : 0;
    if (maxDelta > 20) score -= 15;

    // 3. Odd/Even Balance
    const oddCount = candidate.filter(n => n % 2 !== 0).length;
    const evenCount = candidate.length - oddCount;
    const oddRatio = oddCount / candidate.length;
    if (oddRatio < 0.3 || oddRatio > 0.7) score -= 15;

    // 4. High/Low Balance
    const lowCount = candidate.filter(n => n <= midPoint).length;
    const highCount = candidate.length - lowCount;
    const lowRatio = lowCount / candidate.length;
    if (lowRatio < 0.3 || lowRatio > 0.7) score -= 15;

    // 5. Decade Spread
    const decades = new Set(candidate.map(n => Math.floor(n / 10)));
    const decadeCount = decades.size;
    if (decadeCount < Math.min(3, Math.ceil(reqCount / 3))) score -= 15;

    // 6. Frequency Blend
    let hotCount = 0;
    let coldCount = 0;
    let warmCount = 0;
    candidate.forEach(n => {
      if (hotSet.has(n)) hotCount++;
      else if (coldSet.has(n)) coldCount++;
      else warmCount++;
    });
    if (hotCount === 0) score -= 10;
    if (coldCount === candidate.length) score -= 20;

    // 7. Sum range check
    const sum = candidate.reduce((a, b) => a + b, 0);
    const expectedAvgSumPerBall = (1 + maxNum) / 2;
    const targetSum = expectedAvgSumPerBall * reqCount;
    const sumDiff = Math.abs(sum - targetSum) / targetSum;
    if (sumDiff > 0.3) score -= 15;

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;

      let grade = "S";
      if (score >= 120) grade = "S+ (Độ Phủ Tối Ưu)";
      else if (score >= 100) grade = "A+ (Mạng Lưới Tốt)";
      else if (score >= 80) grade = "A (Đạt Chuẩn)";
      else grade = "B (Trung Bình)";

      const theoreticalNotes: string[] = [];
      theoreticalNotes.push(\`Đồ thị Không gian Gershgorin: Lưới Bao bắt được \${internalEdges} điểm giao cắt (ái lực cặp) trong 100 kỳ gần nhất.\`);
      theoreticalNotes.push(\`Lý thuyết Tần Suất Blend: Khóa chặt \${hotCount} số Nóng (Hot) làm Hạt nhân, \${warmCount} số Ấm (Cộng hưởng), và giăng bẫy \${coldCount} số Lạnh (Dị biệt).\`);
      theoreticalNotes.push(\`Lý thuyết Delta: Bước nhảy trung bình = \${deltaAvg.toFixed(1)} (Bung lưới đều, không dồn cục).\`);
      theoreticalNotes.push(\`Lý thuyết Âm/Dương: \${oddCount} Lẻ - \${evenCount} Chẵn.\`);
      theoreticalNotes.push(\`Lý thuyết Nhóm Số (Decades): Bủa vây qua \${decadeCount} nhóm hàng chục khác nhau.\`);
      
      bestBreakdown = {
        qualityScore: parseFloat(score.toFixed(1)),
        ratingGrade: grade,
        deltaAvg: parseFloat(deltaAvg.toFixed(1)),
        oddCount,
        evenCount,
        lowCount,
        highCount,
        decadeCount,
        sum,
        hotCount,
        warmCount,
        coldCount,
        theoreticalNotes
      };
    }
  }

  const sn = is535 ? (specialNumber || Math.floor(Math.random() * 12) + 1) : undefined;
  const backtestRes = backtestBaoTicket(dataset, product, baoType, bestCandidate, sn);

  return {
    baoNumbers: bestCandidate,
    specialNumber: sn,
    breakdown: bestBreakdown,
    backtestResult: backtestRes
  };
}
`;

content = content.replace(/function generateOptimizedBaoNumbers_OLD[\s\S]*?return \{\s*baoNumbers: bestCandidate,\s*specialNumber: sn,\s*breakdown: bestBreakdown,\s*backtestResult: backtestRes\s*\};\s*\}/, newFunc);
fs.writeFileSync('server.ts', content);
