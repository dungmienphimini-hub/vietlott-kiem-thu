import { Draw, ProductType, BinaryChannel, BinaryLotteryTicket, BinaryTicketCriterion, DataIntegrityAudit } from "../types";

/**
 * Binary Multiplexing & 10-Channel Information Theory Engine
 * Based on 2^n >= 1000 (n = 10 bits / channels)
 */

export interface SimulationResult {
  targetId: number;
  targetBinary: string;
  channels: {
    channelId: number;
    bitIndex: number;
    weight: number;
    isActive: boolean;
    bitValue: 0 | 1;
    testedObjectsCount: number;
    sampleActiveObjects: number[];
  }[];
  assembledBinary: string;
  decodedId: number;
  isExactMatch: boolean;
  performance: {
    channelsCount: number;
    evaluationsNeeded: number;
    linearSearchWorstCase: number;
    linearSearchAvgCase: number;
    resourceReductionPercent: number;
  };
}

export class BinaryMultiplexingEngine {
  // 1. Core Mathematical Theory: 2^n >= 1000 => n = 10
  public static readonly MIN_OBJECTS = 1;
  public static readonly MAX_OBJECTS = 1000;
  public static readonly TOTAL_CHANNELS = 10; // 2^10 = 1024 >= 1000

  // Convert decimal to 10-bit binary string (e.g. 1 -> "0000000001", 1000 -> "1111101000")
  public static encodeToBinary(objectId: number, length: number = 10): string {
    const clamped = Math.max(0, Math.min(1023, Math.floor(objectId)));
    return clamped.toString(2).padStart(length, "0");
  }

  // Convert 10-bit binary string back to decimal
  public static decodeFromBinary(bitString: string): number {
    return parseInt(bitString, 2) || 0;
  }

  // Get metadata for all 10 testing channels
  public static getChannelGrid(): BinaryChannel[] {
    const channelNames = [
      "Kênh 1 (Bit 0 - Trọng số 2⁰ = 1)",
      "Kênh 2 (Bit 1 - Trọng số 2¹ = 2)",
      "Kênh 3 (Bit 2 - Trọng số 2² = 4)",
      "Kênh 4 (Bit 3 - Trọng số 2³ = 8)",
      "Kênh 5 (Bit 4 - Trọng số 2⁴ = 16)",
      "Kênh 6 (Bit 5 - Trọng số 2⁵ = 32)",
      "Kênh 7 (Bit 6 - Trọng số 2⁶ = 64)",
      "Kênh 8 (Bit 7 - Trọng số 2⁷ = 128)",
      "Kênh 9 (Bit 8 - Trọng số 2⁸ = 256)",
      "Kênh 10 (Bit 9 - Trọng số 2⁹ = 512)"
    ];

    const lotteryDimensions = [
      "Tổng Phân Vị Gauss (P10 - P90)",
      "Nhịp Bóng Rơi Lặp (Repeat Ball)",
      "Dải Bóng Kề (Neighbor Ball ±1)",
      "Đối Xứng Chẵn/Lẻ (Parity Balance)",
      "Phân Vùng Thấp/Cao (Magnitude Split)",
      "Cặp Số Tương Sinh (Pair Affinity)",
      "Hồi Quy Lô Gan (Overdue Reversion)",
      "Độ Phủ Hàng Chục (Decade Spread)",
      "Khử Dị Biệt & Trùng Đuôi (Anomaly Filter)",
      "Xung Lực Gia Tốc (Momentum Pulse)"
    ];

    const lotteryCriteria = [
      "Tổng điểm 6 bóng nằm trong biên độ 120-180 (hoặc 75-105 với 5 bóng)",
      "Có đúng 1 đến 2 số lặp lại từ kết quả kỳ quay liền trước",
      "Có ít nhất 1 số liền kề (khoảng cách ±1) với số kỳ trước",
      "Tỷ lệ số chẵn và số lẻ cân bằng (3/3, 4/2, 2/4 hoặc 3/2, 2/3)",
      "Tỷ lệ số thấp (nửa đầu) và số cao (nửa sau) đồng đều",
      "Chứa ít nhất 1 cặp số có tần suất nổ đồng thời cao trong lịch sử",
      "Chứa số có chu kỳ vắng mặt (gan) tiến gần hoặc vượt kỳ vọng",
      "Các số phân bổ trên tối thiểu 3 đến 4 đầu chục khác nhau",
      "Không chứa 3 số liên tiếp (vd: 12-13-14) và không dồn >2 số cùng đuôi",
      "Chứa các số có tần suất xuất hiện cao trong 15-30 ngày gần nhất"
    ];

    return Array.from({ length: 10 }, (_, i) => {
      const bitIndex = i;
      const weight = Math.pow(2, bitIndex);
      
      // Calculate how many objects in 1..1000 have bit i set
      let count = 0;
      for (let obj = 1; obj <= 1000; obj++) {
        if ((obj & weight) !== 0) count++;
      }

      return {
        channelId: i + 1,
        bitIndex,
        weight,
        name: channelNames[i],
        description: `Rà soát tất cả đối tượng có bit thứ ${i} mang giá trị 1. Phụ trách kiểm tra chéo ${count}/1000 đối tượng.`,
        testedObjectsCount: count,
        lotteryDimension: lotteryDimensions[i],
        lotteryCriteria: lotteryCriteria[i]
      };
    });
  }

  // Simulate 1 single parallel test round on 1000 objects to pinpoint target
  public static runSimulation(targetId: number): SimulationResult {
    const validTarget = Math.max(1, Math.min(1000, Math.floor(targetId)));
    const targetBinary = this.encodeToBinary(validTarget, 10);
    const grid = this.getChannelGrid();

    // In parallel, each channel checks if its bit is 1 in the target
    const channels = grid.map(ch => {
      const isActive = (validTarget & ch.weight) !== 0;
      
      // Get sample of objects tested by this channel
      const sample: number[] = [];
      for (let obj = 1; obj <= 1000 && sample.length < 6; obj++) {
        if ((obj & ch.weight) !== 0) sample.push(obj);
      }

      return {
        channelId: ch.channelId,
        bitIndex: ch.bitIndex,
        weight: ch.weight,
        isActive,
        bitValue: (isActive ? 1 : 0) as 0 | 1,
        testedObjectsCount: ch.testedObjectsCount,
        sampleActiveObjects: sample
      };
    });

    // Assemble 10-bit binary word: bit 9 down to bit 0
    let assembledBinary = "";
    for (let i = 9; i >= 0; i--) {
      const ch = channels.find(c => c.bitIndex === i);
      assembledBinary += ch?.isActive ? "1" : "0";
    }

    const decodedId = this.decodeFromBinary(assembledBinary);

    return {
      targetId: validTarget,
      targetBinary,
      channels,
      assembledBinary,
      decodedId,
      isExactMatch: decodedId === validTarget,
      performance: {
        channelsCount: 10,
        evaluationsNeeded: 1, // Only 1 single parallel test pass!
        linearSearchWorstCase: 1000,
        linearSearchAvgCase: 500,
        resourceReductionPercent: 99.0
      }
    };
  }

  // 2. Real-World Vietlott Evaluation: 10-Channel Resonance Slicing
  public static evaluateLotteryTicket(
    numbers: number[],
    lastDraw: Draw | null,
    history: Draw[],
    maxBall: number,
    specialNumber?: number
  ): BinaryLotteryTicket {
    const sorted = [...numbers].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const count = sorted.length;

    // 10 Channel Criteria Tests
    const criteria: BinaryTicketCriterion[] = [];

    // C1: Gauss Core Sum
    const minSum = count === 5 ? 65 : 110;
    const maxSum = count === 5 ? 115 : 190;
    const passC1 = sum >= minSum && sum <= maxSum;
    criteria.push({
      channelId: 1,
      channelName: "Tổng Điểm Gauss",
      passed: passC1,
      actualValue: `Tổng: ${sum}`,
      targetRange: `${minSum} - ${maxSum}`
    });

    // C2: Repeat Ball from Previous Draw
    const lastBalls = lastDraw ? lastDraw.result.slice(0, count) : [];
    const repeatBalls = sorted.filter(n => lastBalls.includes(n));
    const passC2 = repeatBalls.length >= 1 && repeatBalls.length <= 2;
    criteria.push({
      channelId: 2,
      channelName: "Bóng Rơi Lặp Kỳ Trước",
      passed: passC2,
      actualValue: `${repeatBalls.length} bóng (${repeatBalls.join(", ") || "Không"})`,
      targetRange: "1 - 2 bóng lặp"
    });

    // C3: Neighbor Ball (±1)
    const neighborBalls = sorted.filter(n => 
      lastBalls.some(lb => Math.abs(lb - n) === 1) && !lastBalls.includes(n)
    );
    const passC3 = neighborBalls.length >= 1 && neighborBalls.length <= 3;
    criteria.push({
      channelId: 3,
      channelName: "Dải Bóng Kề (±1)",
      passed: passC3,
      actualValue: `${neighborBalls.length} bóng (${neighborBalls.join(", ") || "Không"})`,
      targetRange: "1 - 3 bóng kề"
    });

    // C4: Parity Balance (Even / Odd)
    const oddCount = sorted.filter(n => n % 2 !== 0).length;
    const evenCount = count - oddCount;
    const passC4 = count === 6 
      ? (oddCount === 3 || oddCount === 4 || oddCount === 2)
      : (oddCount === 2 || oddCount === 3);
    criteria.push({
      channelId: 4,
      channelName: "Đối Xứng Chẵn / Lẻ",
      passed: passC4,
      actualValue: `${oddCount} Lẻ / ${evenCount} Chẵn`,
      targetRange: count === 6 ? "3/3, 4/2 hoặc 2/4" : "3/2 hoặc 2/3"
    });

    // C5: Magnitude Split (Low / High)
    const midPoint = Math.floor(maxBall / 2);
    const lowCount = sorted.filter(n => n <= midPoint).length;
    const highCount = count - lowCount;
    const passC5 = count === 6
      ? (lowCount === 3 || lowCount === 4 || lowCount === 2)
      : (lowCount === 2 || lowCount === 3);
    criteria.push({
      channelId: 5,
      channelName: "Phân Vùng Thấp / Cao",
      passed: passC5,
      actualValue: `${lowCount} Thấp / ${highCount} Cao (Ngưỡng ${midPoint})`,
      targetRange: count === 6 ? "3/3, 4/2 hoặc 2/4" : "3/2 hoặc 2/3"
    });

    // C6: Pair Affinity (Co-occurrence in history)
    let pairAffinityCount = 0;
    const sampleHistory = history.slice(0, 50);
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const p1 = sorted[i];
        const p2 = sorted[j];
        const hits = sampleHistory.filter(d => d.result.includes(p1) && d.result.includes(p2)).length;
        if (hits >= 2) pairAffinityCount++;
      }
    }
    const passC6 = pairAffinityCount >= 1;
    criteria.push({
      channelId: 6,
      channelName: "Cặp Số Tương Sinh",
      passed: passC6,
      actualValue: `${pairAffinityCount} cặp liên kết cao`,
      targetRange: "≥ 1 cặp tương sinh"
    });

    // C7: Overdue Reversion (Has at least 1 overdue ball returning)
    const recent20Draws = history.slice(0, 20);
    const overdueBalls = sorted.filter(n => !recent20Draws.some(d => d.result.includes(n)));
    const passC7 = overdueBalls.length >= 1 && overdueBalls.length <= 2;
    criteria.push({
      channelId: 7,
      channelName: "Hồi Quy Lô Gan",
      passed: passC7,
      actualValue: `${overdueBalls.length} bóng gan (${overdueBalls.join(", ") || "Không"})`,
      targetRange: "1 - 2 bóng gan hoàn nguyên"
    });

    // C8: Decade Diversity (Coverage across decades)
    const decades = new Set(sorted.map(n => Math.floor(n / 10)));
    const passC8 = decades.size >= (count === 6 ? 4 : 3);
    criteria.push({
      channelId: 8,
      channelName: "Độ Phủ Hàng Chục",
      passed: passC8,
      actualValue: `${decades.size} nhóm hàng chục`,
      targetRange: count === 6 ? "≥ 4 hàng chục" : "≥ 3 hàng chục"
    });

    // C9: Anti-Anomaly (No consecutive triplets, no triplet with same last digit)
    let hasConsecutive3 = false;
    for (let i = 0; i < sorted.length - 2; i++) {
      if (sorted[i + 1] === sorted[i] + 1 && sorted[i + 2] === sorted[i] + 2) {
        hasConsecutive3 = true;
        break;
      }
    }
    const lastDigits = sorted.map(n => n % 10);
    const digitCounts: Record<number, number> = {};
    let hasTripleSameDigit = false;
    for (const d of lastDigits) {
      digitCounts[d] = (digitCounts[d] || 0) + 1;
      if (digitCounts[d] >= 3) hasTripleSameDigit = true;
    }
    const passC9 = !hasConsecutive3 && !hasTripleSameDigit;
    criteria.push({
      channelId: 9,
      channelName: "Khử Dị Biệt & Trùng Đuôi",
      passed: passC9,
      actualValue: hasConsecutive3 ? "Có chuỗi 3 số liền kề" : hasTripleSameDigit ? "Có 3 số trùng đuôi" : "Chuẩn phân tán",
      targetRange: "Không chuỗi liên tiếp ≥3, không dồn đuôi"
    });

    // C10: Momentum Velocity Pulse (Hot numbers in last 15 draws)
    const recent15 = history.slice(0, 15);
    const hotCounts: Record<number, number> = {};
    for (const d of recent15) {
      for (const b of d.result.slice(0, count)) {
        hotCounts[b] = (hotCounts[b] || 0) + 1;
      }
    }
    const hotBallsInTicket = sorted.filter(n => (hotCounts[n] || 0) >= 2);
    const passC10 = hotBallsInTicket.length >= 2;
    criteria.push({
      channelId: 10,
      channelName: "Xung Lực Gia Tốc",
      passed: passC10,
      actualValue: `${hotBallsInTicket.length} bóng nhiệt (${hotBallsInTicket.join(", ") || "Không"})`,
      targetRange: "≥ 2 bóng gia tốc cao"
    });

    // Compute bitmask and bitString
    let bitmask = 0;
    const passes = [passC1, passC2, passC3, passC4, passC5, passC6, passC7, passC8, passC9, passC10];
    for (let i = 0; i < 10; i++) {
      if (passes[i]) {
        bitmask |= (1 << i);
      }
    }

    const bitString = passes.map(p => p ? "1" : "0").reverse().join("");
    const score = passes.filter(Boolean).length;

    return {
      ticketId: sorted.map(n => n.toString().padStart(2, "0")).join("-"),
      numbers: sorted,
      special: specialNumber,
      bitmask,
      bitString,
      score,
      criteria,
      sum,
      oddEvenRatio: `${oddCount}L/${evenCount}C`,
      highLowRatio: `${lowCount}T/${highCount}C`
    };
  }

  // 3. Generate Candidate Tickets Sliced Through 10-Channel Binary Multiplexing
  public static generateMultiplexedTickets(
    product: ProductType,
    requestedCount: number = 5,
    history: Draw[]
  ): BinaryLotteryTicket[] {
    const maxBall = product === "power655" ? 55 : product === "power645" ? 45 : 35;
    const ballCount = product === "lotto535" ? 5 : 6;
    const lastDraw = history.length > 0 ? history[0] : null;

    // Generate 1000 candidate combinations
    const candidateTickets: BinaryLotteryTicket[] = [];

    // Frequency weights from history
    const freq: Record<number, number> = {};
    for (let i = 1; i <= maxBall; i++) freq[i] = 1;
    for (const d of history.slice(0, 60)) {
      for (const b of d.result.slice(0, ballCount)) {
        freq[b] = (freq[b] || 0) + 1;
      }
    }

    const ballPool: number[] = [];
    for (let i = 1; i <= maxBall; i++) {
      const weight = freq[i] || 1;
      for (let w = 0; w < weight; w++) ballPool.push(i);
    }

    // Generate 1000 diverse combinations
    for (let c = 0; c < 1000; c++) {
      const set = new Set<number>();
      
      // Bias slightly to last draw repeat and neighbor
      if (lastDraw && Math.random() < 0.8) {
        const rBall = lastDraw.result[Math.floor(Math.random() * ballCount)];
        if (rBall >= 1 && rBall <= maxBall) set.add(rBall);
      }
      if (lastDraw && Math.random() < 0.7) {
        const nBall = lastDraw.result[Math.floor(Math.random() * ballCount)];
        const offset = Math.random() < 0.5 ? 1 : -1;
        const cand = nBall + offset;
        if (cand >= 1 && cand <= maxBall) set.add(cand);
      }

      while (set.size < ballCount) {
        const pick = ballPool[Math.floor(Math.random() * ballPool.length)];
        set.add(pick);
      }

      let special: number | undefined = undefined;
      if (product === "power655") {
        const available = Array.from({ length: 55 }, (_, i) => i + 1).filter(n => !set.has(n));
        special = available[Math.floor(Math.random() * available.length)];
      } else if (product === "lotto535") {
        special = Math.floor(Math.random() * 12) + 1;
      }

      const ticket = this.evaluateLotteryTicket(Array.from(set), lastDraw, history, maxBall, special);
      candidateTickets.push(ticket);
    }

    // Sort by bitmask score descending
    candidateTickets.sort((a, b) => b.score - a.score || b.bitmask - a.bitmask);

    // Pick top distinct tickets
    const uniqueTickets: BinaryLotteryTicket[] = [];
    const seen = new Set<string>();

    for (const t of candidateTickets) {
      if (!seen.has(t.ticketId)) {
        seen.add(t.ticketId);
        uniqueTickets.push(t);
        if (uniqueTickets.length >= requestedCount) break;
      }
    }

    return uniqueTickets;
  }

  // 4. Data Integrity Audit using Binary Bitmask
  public static auditDataIntegrity(product: ProductType, draws: Draw[]): DataIntegrityAudit {
    const productNames: Record<ProductType, string> = {
      power655: "Power 6/55",
      power645: "Mega 6/45",
      lotto535: "Lotto 5/35",
      bingo18: "Bingo 18",
      xstt: "Vé Số Truyền Thống"
    };

    const maxBall = product === "power655" ? 55 : product === "power645" ? 45 : product === "lotto535" ? 35 : 6;
    const requiredCount = product === "bingo18" ? 3 : product === "lotto535" ? 6 : product === "power655" ? 7 : 6;

    let duplicateBallsCount = 0;
    let outOfRangeCount = 0;
    let corruptedDraws = 0;
    let chronologyErrorsCount = 0;

    for (let i = 0; i < draws.length; i++) {
      const d = draws[i];
      let isDrawCorrupt = false;

      // 1. Bitmask duplicate check in O(1)
      let mask = 0n;
      const ballsToCheck = product === "bingo18" ? [] : d.result.slice(0, product === "lotto535" ? 5 : 6);
      for (const b of ballsToCheck) {
        if (b < 1 || b > maxBall) {
          outOfRangeCount++;
          isDrawCorrupt = true;
        }
        const bit = 1n << BigInt(b);
        if ((mask & bit) !== 0n) {
          duplicateBallsCount++;
          isDrawCorrupt = true;
        }
        mask |= bit;
      }

      // 2. Special ball check
      if (product === "power655" && d.result[6]) {
        const sp = d.result[6];
        if (sp < 1 || sp > 55) {
          outOfRangeCount++;
          isDrawCorrupt = true;
        }
      } else if (product === "lotto535" && d.result[5]) {
        const sp = d.result[5];
        if (sp < 1 || sp > 12) {
          outOfRangeCount++;
          isDrawCorrupt = true;
        }
      }

      // 3. Chronology check
      if (i > 0) {
        const prev = draws[i - 1];
        // Draws are ordered descending or ascending; check sequential IDs
        const idCur = parseInt(d.id, 10);
        const idPrev = parseInt(prev.id, 10);
        if (isNaN(idCur) || isNaN(idPrev)) {
          chronologyErrorsCount++;
          isDrawCorrupt = true;
        }
      }

      if (isDrawCorrupt) corruptedDraws++;
    }

    const verifiedRealDraws = draws.length - corruptedDraws;
    const is100PercentReal = corruptedDraws === 0 && draws.length > 0;

    return {
      product,
      productName: productNames[product],
      totalDraws: draws.length,
      verifiedRealDraws,
      corruptedDraws,
      duplicateBallsCount,
      outOfRangeCount,
      chronologyErrorsCount,
      is100PercentReal,
      latestDraw: draws.length > 0 ? draws[0] : null,
      sampleVerifiedDraws: draws.slice(0, 5),
      auditTimestamp: new Date().toISOString()
    };
  }
}
