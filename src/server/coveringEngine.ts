// Combinatorial Covering & Anti-Overlap Engine for Maximizing Lower-Tier Prize Hit Rates
// Tối ưu hóa độ phủ bộ ba (Triplets), cặp số (Pairs) và Số Đặc Biệt (Special Ball Spanning)

export interface CoveringPortfolioResult {
  tickets: Array<{
    numbers: number[];
    specialNumber?: number;
    uniqueTripletsAdded: number;
    uniquePairsAdded: number;
    maxOverlapWithPrior: number;
  }>;
  metrics: {
    totalTickets: number;
    uniqueTriplets: number;
    maxPossibleTriplets: number;
    tripletEfficiencyPercent: number;
    uniquePairs: number;
    distinctNumbersCount: number;
    drumCoveragePercent: number;
    distinctSpecialCount: number;
    theoreticalDrawWinProbPercent: number;
  };
}

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let r = 1;
  for (let i = 1; i <= k; i++) {
    r = (r * (n - i + 1)) / i;
  }
  return r;
}

function getTripletKey(a: number, b: number, c: number): number {
  // Numbers <= 55 fit in 6 bits each (18 bits total)
  return (a << 12) | (b << 6) | c;
}

function getPairKey(a: number, b: number): number {
  return (a << 6) | b;
}

/**
 * Generates an anti-correlated, maximum-triplet-coverage portfolio of M tickets.
 * Maximizes P(at least 1 winning ticket per draw) for lower-tier prizes (3/6, 3/5, Special Ball).
 */
export function generateLowTierMaxHitPortfolio(params: {
  product: "power655" | "power645" | "lotto535";
  maxNum: number;
  selectCount: number;
  ticketCount: number;
  rankedBalls: Array<{ number: number; score: number }>;
  specialRanked?: number[];
  lockedAnchors?: number[];
  lockedSpecial?: number;
  avgSum: number;
}): CoveringPortfolioResult {
  const {
    product,
    maxNum,
    selectCount,
    ticketCount,
    rankedBalls,
    specialRanked = [],
    lockedAnchors = [],
    lockedSpecial,
    avgSum,
  } = params;

  const is535 = product === "lotto535";
  const scoreByNum = new Map<number, number>();
  for (const b of rankedBalls) {
    scoreByNum.set(b.number, b.score);
  }

  // Build ordered ball pool: top ranked balls first, ensuring all 1..maxNum are available
  const orderedPool: number[] = rankedBalls.map((b) => b.number);
  for (let n = 1; n <= maxNum; n++) {
    if (!scoreByNum.has(n)) {
      orderedPool.push(n);
      scoreByNum.set(n, 0);
    }
  }

  // Determine how wide the candidate pool should be:
  // If no user anchors are locked, we want enough distinct numbers to cover ticketCount * selectCount if possible!
  const minDistinctNeeded = Math.min(maxNum, Math.max(selectCount * 2, ticketCount * selectCount));
  const activePoolSize = Math.min(maxNum, Math.max(minDistinctNeeded, Math.round(maxNum * 0.8)));
  const activePool = orderedPool.slice(0, activePoolSize);

  const selectedTickets: CoveringPortfolioResult["tickets"] = [];
  const coveredTriplets = new Set<number>();
  const coveredPairs = new Set<number>();
  const ballUsageCount = new Map<number, number>();
  for (let n = 1; n <= maxNum; n++) ballUsageCount.set(n, 0);

  // Deterministic PRNG for reproducible candidate sampling per draw state
  let seed = 2166136261 ^ (maxNum * 31 + ticketCount * 17 + orderedPool.slice(0, 6).reduce((a, b) => a + b, 0));
  const nextRand = () => {
    seed = Math.imul(seed ^ (seed >>> 16), 2246822507);
    seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
    return ((seed ^= seed >>> 16) >>> 0) / 4294967296;
  };

  // Special ball rotation for Lotto 5/35: maximize distinct special balls across tickets
  const specOrder = specialRanked.length > 0 ? [...specialRanked] : Array.from({ length: 12 }, (_, i) => i + 1);
  for (let s = 1; s <= 12; s++) {
    if (!specOrder.includes(s)) specOrder.push(s);
  }

  const userAnchors = lockedAnchors.filter((n) => n >= 1 && n <= maxNum).slice(0, selectCount - 1);

  for (let step = 0; step < ticketCount; step++) {
    // Generate diverse candidate tickets for this slot
    const candidates: number[][] = [];
    const seenKeys = new Set<string>();

    // Candidate 0: greedy unused-balls first (guarantees disjointness when possible)
    const unusedSorted = [...orderedPool]
      .filter((n) => !userAnchors.includes(n))
      .sort((a, b) => {
        const ua = ballUsageCount.get(a) || 0;
        const ub = ballUsageCount.get(b) || 0;
        if (ua !== ub) return ua - ub;
        return (scoreByNum.get(b) || 0) - (scoreByNum.get(a) || 0);
      });

    const greedyBase = [...userAnchors, ...unusedSorted.slice(0, selectCount - userAnchors.length)].sort((a, b) => a - b);
    candidates.push(greedyBase);
    seenKeys.add(greedyBase.join(","));

    // Generate 450 diverse candidates prioritizing least-used balls + structural balance
    for (let c = 0; c < 450; c++) {
      const picked = new Set<number>(userAnchors);
      // Mix of least-used pool (75%) and full active pool (25%)
      const poolSource = c < 340 ? unusedSorted.slice(0, Math.min(unusedSorted.length, selectCount * 3)) : activePool;
      let guard = 0;
      while (picked.size < selectCount && guard < 100) {
        guard++;
        const idx = Math.floor(Math.pow(nextRand(), 1.35) * poolSource.length);
        const num = poolSource[idx];
        if (num >= 1 && num <= maxNum) picked.add(num);
      }
      if (picked.size < selectCount) {
        for (const n of unusedSorted) {
          if (picked.size >= selectCount) break;
          picked.add(n);
        }
      }
      const arr = Array.from(picked).sort((a, b) => a - b);
      const key = arr.join(",");
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        candidates.push(arr);
      }
    }

    // Score each candidate strictly for maximum lower-tier coverage + healthy structure
    let bestCand = greedyBase;
    let bestObj = -Infinity;
    let bestNewTriplets = 0;
    let bestNewPairs = 0;
    let bestMaxOverlap = 0;

    for (const cand of candidates) {
      let newTriplets = 0;
      let newPairs = 0;
      let totalBallReuse = 0;
      let qualitySum = 0;

      for (let i = 0; i < cand.length; i++) {
        const a = cand[i];
        totalBallReuse += ballUsageCount.get(a) || 0;
        qualitySum += scoreByNum.get(a) || 0;
        for (let j = i + 1; j < cand.length; j++) {
          const b = cand[j];
          if (!coveredPairs.has(getPairKey(a, b))) newPairs++;
          for (let m = j + 1; m < cand.length; m++) {
            const c = cand[m];
            if (!coveredTriplets.has(getTripletKey(a, b, c))) newTriplets++;
          }
        }
      }

      let maxOverlap = 0;
      for (const prev of selectedTickets) {
        let ov = 0;
        for (const n of cand) {
          if (prev.numbers.includes(n)) ov++;
        }
        if (ov > maxOverlap) maxOverlap = ov;
      }

      // Mild structural balance check (avoid degenerate tickets like 1-2-3-4-5-6)
      const sum = cand.reduce((acc, v) => acc + v, 0);
      const odd = cand.filter((v) => v % 2 === 1).length;
      const sumPenalty = Math.abs(sum - avgSum) > avgSum * 0.45 ? -15 : 0;
      const parityPenalty = odd === 0 || odd === selectCount ? -12 : 0;

      // Primary objective: maximize unique triplets & pairs, penalize ball reuse & overlap
      const obj =
        newTriplets * 25 +
        newPairs * 8 -
        totalBallReuse * 14 -
        maxOverlap * 18 +
        qualitySum * 0.05 +
        sumPenalty +
        parityPenalty;

      if (obj > bestObj) {
        bestObj = obj;
        bestCand = cand;
        bestNewTriplets = newTriplets;
        bestNewPairs = newPairs;
        bestMaxOverlap = maxOverlap;
      }
    }

    // Commit best candidate
    for (let i = 0; i < bestCand.length; i++) {
      const a = bestCand[i];
      ballUsageCount.set(a, (ballUsageCount.get(a) || 0) + 1);
      for (let j = i + 1; j < bestCand.length; j++) {
        const b = bestCand[j];
        coveredPairs.add(getPairKey(a, b));
        for (let m = j + 1; m < bestCand.length; m++) {
          coveredTriplets.add(getTripletKey(a, b, bestCand[m]));
        }
      }
    }

    const assignedSpecial = is535
      ? lockedSpecial && lockedSpecial >= 1 && lockedSpecial <= 12
        ? lockedSpecial
        : specOrder[step % specOrder.length]
      : undefined;

    selectedTickets.push({
      numbers: bestCand,
      specialNumber: assignedSpecial,
      uniqueTripletsAdded: bestNewTriplets,
      uniquePairsAdded: bestNewPairs,
      maxOverlapWithPrior: bestMaxOverlap,
    });
  }

  const distinctNums = new Set(selectedTickets.flatMap((t) => t.numbers));
  const distinctSpecs = new Set(selectedTickets.map((t) => t.specialNumber).filter((s): s is number => s !== undefined));
  const tripletsPerTicket = comb(selectCount, 3);
  const maxPossibleTriplets = Math.min(comb(maxNum, 3), ticketCount * tripletsPerTicket);
  const tripletEfficiencyPercent = parseFloat(((coveredTriplets.size / Math.max(1, maxPossibleTriplets)) * 100).toFixed(1));

  // Calculate theoretical single-draw win probability for the portfolio
  let theoreticalDrawWinProbPercent = 0;
  if (product === "power655") {
    const pSingle = (comb(6, 3) * comb(49, 3) + comb(6, 4) * comb(49, 2) + comb(6, 5) * comb(49, 1) + 1) / comb(55, 6);
    // For low-overlap covering, P(at least 1 hit) is approximately 1 - (1 - pSingle)^M (slightly higher when triplets are disjoint)
    theoreticalDrawWinProbPercent = parseFloat(((1 - Math.pow(1 - pSingle, ticketCount)) * 100).toFixed(2));
  } else if (product === "power645") {
    const pSingle = (comb(6, 3) * comb(39, 3) + comb(6, 4) * comb(39, 2) + comb(6, 5) * comb(39, 1) + 1) / comb(45, 6);
    theoreticalDrawWinProbPercent = parseFloat(((1 - Math.pow(1 - pSingle, ticketCount)) * 100).toFixed(2));
  } else {
    // Lotto 5/35: P(any prize) = 1 - P(no main>=3 on any ticket) * P(no spec match on any ticket)
    const pMain3Plus = (comb(5, 3) * comb(30, 2) + comb(5, 4) * comb(30, 1) + 1) / comb(35, 5);
    const pNoMainWin = Math.pow(1 - pMain3Plus, ticketCount);
    const pSpecHit = Math.min(1, distinctSpecs.size / 12);
    const pAnyWin = 1 - pNoMainWin * (1 - pSpecHit);
    theoreticalDrawWinProbPercent = parseFloat((pAnyWin * 100).toFixed(2));
  }

  return {
    tickets: selectedTickets,
    metrics: {
      totalTickets: selectedTickets.length,
      uniqueTriplets: coveredTriplets.size,
      maxPossibleTriplets,
      tripletEfficiencyPercent,
      uniquePairs: coveredPairs.size,
      distinctNumbersCount: distinctNums.size,
      drumCoveragePercent: parseFloat(((distinctNums.size / maxNum) * 100).toFixed(1)),
      distinctSpecialCount: distinctSpecs.size,
      theoreticalDrawWinProbPercent,
    },
  };
}

/**
 * Unbiased Abbreviated Covering Wheel Generator.
 * Avoids lexicographical candidatePool.slice(0, 2000) truncation when C(N, k) is large.
 */
export function generateCoveringWheelUnbiased(seeds: number[], k: number, targetCount: number) {
  seeds = Array.from(new Set(seeds)).sort((a, b) => a - b);
  const N = seeds.length;
  if (N <= k) {
    return {
      tickets: [seeds],
      pairsCovered: comb(N, 2),
      totalPairs: comb(N, 2),
      pairCoveragePercent: 100,
      tripletsCovered: Math.max(1, comb(N, 3)),
      totalTriplets: Math.max(1, comb(N, 3)),
      tripletCoveragePercent: 100,
    };
  }

  const totalPairs = comb(N, 2);
  const totalTriplets = Math.max(1, comb(N, 3));
  const totalComb = comb(N, k);

  let candidatePool: number[][] = [];
  if (totalComb <= 3000) {
    const backtrack = (start: number, curr: number[]) => {
      if (curr.length === k) {
        candidatePool.push([...curr]);
        return;
      }
      for (let i = start; i < N; i++) {
        curr.push(seeds[i]);
        backtrack(i + 1, curr);
        curr.pop();
      }
    };
    backtrack(0, []);
  } else {
    // Stratified deterministic sampling across all seeds (no truncation bias)
    let rngState = 1337 ^ N ^ k;
    const rand = () => {
      rngState = Math.imul(rngState ^ (rngState >>> 16), 2246822507);
      rngState = Math.imul(rngState ^ (rngState >>> 13), 3266489909);
      return ((rngState ^= rngState >>> 16) >>> 0) / 4294967296;
    };
    const seen = new Set<string>();
    let attempts = 0;
    while (candidatePool.length < 2400 && attempts < 12000) {
      attempts++;
      const pool = [...seeds];
      const ticket: number[] = [];
      for (let i = 0; i < k; i++) {
        const idx = Math.floor(rand() * pool.length);
        ticket.push(pool[idx]);
        pool.splice(idx, 1);
      }
      ticket.sort((a, b) => a - b);
      const key = ticket.join(",");
      if (!seen.has(key)) {
        seen.add(key);
        candidatePool.push(ticket);
      }
    }
  }

  const selectedTickets: number[][] = [];
  const coveredPairs = new Set<number>();
  const coveredTriplets = new Set<number>();
  const numFreq = new Map<number, number>(seeds.map((s) => [s, 0]));

  for (let step = 0; step < targetCount; step++) {
    let bestTicket: number[] | null = null;
    let bestScore = -Infinity;

    for (let cIdx = 0; cIdx < candidatePool.length; cIdx++) {
      const cand = candidatePool[cIdx];
      let newPairs = 0;
      let newTriplets = 0;
      let avgFreq = 0;

      for (let i = 0; i < cand.length; i++) {
        avgFreq += numFreq.get(cand[i]) || 0;
        for (let j = i + 1; j < cand.length; j++) {
          if (!coveredPairs.has(getPairKey(cand[i], cand[j]))) newPairs++;
          for (let m = j + 1; m < cand.length; m++) {
            if (!coveredTriplets.has(getTripletKey(cand[i], cand[j], cand[m]))) newTriplets++;
          }
        }
      }

      const score = newPairs * 12 + newTriplets * 5 - avgFreq * 2.0;
      if (score > bestScore) {
        bestScore = score;
        bestTicket = cand;
      }
    }

    if (bestTicket) {
      selectedTickets.push(bestTicket);
      for (let i = 0; i < bestTicket.length; i++) {
        numFreq.set(bestTicket[i], (numFreq.get(bestTicket[i]) || 0) + 1);
        for (let j = i + 1; j < bestTicket.length; j++) {
          coveredPairs.add(getPairKey(bestTicket[i], bestTicket[j]));
          for (let m = j + 1; m < bestTicket.length; m++) {
            coveredTriplets.add(getTripletKey(bestTicket[i], bestTicket[j], bestTicket[m]));
          }
        }
      }
      candidatePool = candidatePool.filter((c) => c !== bestTicket);
    }
  }

  return {
    tickets: selectedTickets,
    pairsCovered: coveredPairs.size,
    totalPairs,
    pairCoveragePercent: parseFloat(((coveredPairs.size / Math.max(1, totalPairs)) * 100).toFixed(1)),
    tripletsCovered: coveredTriplets.size,
    totalTriplets,
    tripletCoveragePercent: parseFloat(((coveredTriplets.size / Math.max(1, totalTriplets)) * 100).toFixed(1)),
  };
}


export interface HighTierConcentratedResult {
  tickets: Array<{
    numbers: number[];
    specialNumber?: number;
    newQuadsCovered: number;
    antiCrowdScore: number;
  }>;
  clusterSeeds: number[];
  metrics: {
    clusterSize: number;
    uniqueQuadsCovered: number;
    totalClusterQuads: number;
    quadCoveragePercent: number;
    avgAntiCrowdScore: number;
    concentratedSpecials: number[];
  };
}

/**
 * Anti-Popularity (Anti-Crowd) Score (0 - 100):
 * Penalizes birthday-only combinations (<=31), arithmetic progressions, and heavy round multiples
 * so that if a high-tier prize hits, payout splitting is minimized.
 */
export function computeAntiPopularityScore(numbers: number[], maxNum: number): number {
  let score = 100;
  const sorted = [...numbers].sort((a, b) => a - b);

  // 1. Birthday bias check (1..31)
  if (maxNum > 31) {
    const highOver31 = sorted.filter((n) => n > 31).length;
    if (highOver31 === 0) score -= 22;
    else if (highOver31 === 1) score -= 8;
  }

  // 2. Arithmetic progression check (constant or near-constant step)
  const diffs: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    diffs.push(sorted[i] - sorted[i - 1]);
  }
  const uniqueDiffs = new Set(diffs).size;
  if (uniqueDiffs === 1) score -= 35;
  else if (uniqueDiffs === 2 && sorted.length >= 5) score -= 12;

  // 3. Round multiples of 5 or 10
  const mult5Count = sorted.filter((n) => n % 5 === 0).length;
  if (mult5Count >= 4) score -= 18;
  else if (mult5Count === 3) score -= 6;

  // 4. Same last digit cluster (e.g. 05-15-25-35)
  const lastDigits = new Map<number, number>();
  for (const n of sorted) {
    const d = n % 10;
    lastDigits.set(d, (lastDigits.get(d) || 0) + 1);
  }
  const maxSameTail = Math.max(...lastDigits.values());
  if (maxSameTail >= 3) score -= 14;

  return Math.max(20, Math.min(100, score));
}

/**
 * High-Tier Concentrated Mode (Nén Cụm Săn Giải Cao):
 * Concentrates tickets onto a tight 7-9 ball seed cluster, maximizing 4-subset (quad) coverage
 * and unifying the Special Ball (for Lotto 5/35) to maximize 4/5, 4/5+ĐB, and 5/5 hits.
 */
export function generateHighTierConcentratedPortfolio(params: {
  product: "power655" | "power645" | "lotto535";
  maxNum: number;
  selectCount: number;
  ticketCount: number;
  rankedBalls: Array<{ number: number; score: number }>;
  specialRanked?: number[];
  lockedAnchors?: number[];
  lockedSpecial?: number;
}): HighTierConcentratedResult {
  const {
    product,
    maxNum,
    selectCount,
    ticketCount,
    rankedBalls,
    specialRanked = [],
    lockedAnchors = [],
    lockedSpecial,
  } = params;

  const is535 = product === "lotto535";
  const scoreMap = new Map<number, number>(rankedBalls.map((b) => [b.number, b.score]));

  // Pick tight seed cluster: 7-8 balls for 3-6 tickets, 9-10 balls for larger ticket counts
  const clusterSize = Math.min(
    maxNum,
    ticketCount <= 4 ? selectCount + 2 : ticketCount <= 10 ? selectCount + 3 : selectCount + 4
  );

  const userAnchors = lockedAnchors.filter((n) => n >= 1 && n <= maxNum).slice(0, selectCount - 1);
  const clusterSet = new Set<number>(userAnchors);
  for (const b of rankedBalls) {
    if (clusterSet.size >= clusterSize) break;
    clusterSet.add(b.number);
  }
  for (let n = 1; n <= maxNum && clusterSet.size < clusterSize; n++) {
    clusterSet.add(n);
  }
  const clusterSeeds = Array.from(clusterSet).sort((a, b) => a - b);

  // Enumerate all combinations C(clusterSize, selectCount) — e.g. C(7,5)=21, C(8,5)=56, C(9,6)=84
  const allCombos: number[][] = [];
  const backtrack = (start: number, curr: number[]) => {
    if (curr.length === selectCount) {
      if (userAnchors.every((a) => curr.includes(a))) {
        allCombos.push([...curr]);
      }
      return;
    }
    for (let i = start; i < clusterSeeds.length; i++) {
      curr.push(clusterSeeds[i]);
      backtrack(i + 1, curr);
      curr.pop();
    }
  };
  backtrack(0, []);

  // Helper to get 4-subset (quad) keys for a ticket
  const getQuads = (nums: number[]): number[] => {
    const quads: number[] = [];
    const L = nums.length;
    for (let a = 0; a < L; a++) {
      for (let b = a + 1; b < L; b++) {
        for (let c = b + 1; c < L; c++) {
          for (let d = c + 1; d < L; d++) {
            quads.push((nums[a] << 18) | (nums[b] << 12) | (nums[c] << 6) | nums[d]);
          }
        }
      }
    }
    return quads;
  };

  const totalClusterQuads = comb(clusterSeeds.length, 4);
  const coveredQuads = new Set<number>();
  const coveredTriplets = new Set<number>();
  const selectedTickets: HighTierConcentratedResult["tickets"] = [];
  let remaining = [...allCombos];

  // Determine concentrated special ball(s) for Lotto 5/35
  const primarySpec =
    lockedSpecial && lockedSpecial >= 1 && lockedSpecial <= 12
      ? lockedSpecial
      : specialRanked[0] || 7;
  const secondarySpec = specialRanked[1] && specialRanked[1] !== primarySpec ? specialRanked[1] : primarySpec;

  for (let step = 0; step < ticketCount && remaining.length > 0; step++) {
    let bestIdx = 0;
    let bestObj = -Infinity;
    let bestNewQuads = 0;
    let bestAntiCrowd = 100;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      const quads = getQuads(cand);
      let newQuads = 0;
      for (const q of quads) {
        if (!coveredQuads.has(q)) newQuads++;
      }

      let newTrips = 0;
      for (let a = 0; a < cand.length; a++) {
        for (let b = a + 1; b < cand.length; b++) {
          for (let c = b + 1; c < cand.length; c++) {
            if (!coveredTriplets.has(getTripletKey(cand[a], cand[b], cand[c]))) newTrips++;
          }
        }
      }

      const antiCrowd = computeAntiPopularityScore(cand, maxNum);
      const qualitySum = cand.reduce((acc, n) => acc + (scoreMap.get(n) || 0), 0);

      // Prioritize 4-subset (quad) coverage first, then triplets, then anti-crowd & ball quality
      const obj = newQuads * 40 + newTrips * 6 + antiCrowd * 0.25 + qualitySum * 0.04;
      if (obj > bestObj) {
        bestObj = obj;
        bestIdx = i;
        bestNewQuads = newQuads;
        bestAntiCrowd = antiCrowd;
      }
    }

    const chosen = remaining[bestIdx];
    remaining.splice(bestIdx, 1);

    for (const q of getQuads(chosen)) coveredQuads.add(q);
    for (let a = 0; a < chosen.length; a++) {
      for (let b = a + 1; b < chosen.length; b++) {
        for (let c = b + 1; c < chosen.length; c++) {
          coveredTriplets.add(getTripletKey(chosen[a], chosen[b], chosen[c]));
        }
      }
    }

    // For <= 5 tickets, unify onto the #1 Special Ball so any 4/5 main hit also hits Giải Nhì;
    // for 6+ tickets, split 70/30 between top-1 and top-2 special balls.
    const assignedSpec = is535
      ? lockedSpecial && lockedSpecial >= 1 && lockedSpecial <= 12
        ? lockedSpecial
        : ticketCount <= 5 || step < Math.ceil(ticketCount * 0.7)
        ? primarySpec
        : secondarySpec
      : undefined;

    selectedTickets.push({
      numbers: chosen,
      specialNumber: assignedSpec,
      newQuadsCovered: bestNewQuads,
      antiCrowdScore: bestAntiCrowd,
    });
  }

  const avgAntiCrowdScore = parseFloat(
    (
      selectedTickets.reduce((s, t) => s + t.antiCrowdScore, 0) /
      Math.max(1, selectedTickets.length)
    ).toFixed(1)
  );
  const concentratedSpecials = Array.from(
    new Set(selectedTickets.map((t) => t.specialNumber).filter((s): s is number => s !== undefined))
  );

  return {
    tickets: selectedTickets,
    clusterSeeds,
    metrics: {
      clusterSize: clusterSeeds.length,
      uniqueQuadsCovered: coveredQuads.size,
      totalClusterQuads,
      quadCoveragePercent: parseFloat(((coveredQuads.size / Math.max(1, totalClusterQuads)) * 100).toFixed(1)),
      avgAntiCrowdScore,
      concentratedSpecials,
    },
  };
}
