import React, { useState } from "react";
import { ProductType, BacktestResult, Draw } from "../types";
import { 
  Target, 
  Play, 
  RotateCcw, 
  Award, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  ExternalLink,
  Zap,
  Info,
  Layers,
  BarChart3
} from "lucide-react";
import { motion } from "motion/react";
import { BaoBenchmarkMatrixView } from "./BaoBenchmarkMatrixView";

interface BacktestSimViewProps {
  product: ProductType;
  draws?: Draw[];
  initialNumbers?: number[];
  initialSpecial?: number | number[];
  onToast: (msg: string) => void;
}

const DEFAULT_EMPTY_NUMBERS: number[] = [];

function combinationsCountClient(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let tempK = k;
  if (tempK > n / 2) tempK = n - tempK;
  let res = 1;
  for (let i = 1; i <= tempK; i++) {
    res = (res * (n - i + 1)) / i;
  }
  return Math.round(res);
}

function evaluateBacktestLocally(
  dataset: Draw[],
  product: ProductType,
  numbers: number[],
  specialNumber?: number | number[]
) {
  const is535 = product === "lotto535";
  const mainCount = is535 ? 5 : 6;
  const universe = product === "power645" ? 45 : product === "power655" ? 55 : 35;
  const ticketCost = 10000;
  const N = numbers.length;
  const baoType = `bao${N}`;

  let subTickets = 1;
  if (N === 5 && !is535) {
    subTickets = universe - 5;
  } else if (N === 4 && is535) {
    subTickets = 31;
  } else {
    subTickets = Math.max(1, combinationsCountClient(N, mainCount));
  }
  const specCount = is535 && Array.isArray(specialNumber) ? Math.max(1, specialNumber.length) : 1;
  subTickets *= specCount;

  const costPerDraw = subTickets * ticketCost;
  const totalDrawsTested = dataset.length;
  const totalSpentVND = costPerDraw * totalDrawsTested;

  const prizeValues = {
    jackpot1: product === "power655" ? 30_000_000_000 : product === "power645" ? 12_000_000_000 : 6_000_000_000,
    jackpot2: product === "power655" ? 3_000_000_000 : 0,
    prize1: product === "power655" ? 40_000_000 : 10_000_000,
    prize2: product === "power655" ? 500_000 : product === "power645" ? 300_000 : 5_000_000,
    prize3: product === "power655" ? 50_000 : product === "power645" ? 30_000 : 500_000,
    prize4: is535 ? 100_000 : 0,
    prize5: is535 ? 30_000 : 0,
    consolation: is535 ? 10_000 : 0
  };

  let totalWonVND = 0;
  let jackpot1Count = 0;
  let jackpot2Count = 0;
  let prize1Count = 0;
  let prize2Count = 0;
  let prize3Count = 0;
  let prize4Count = 0;
  let prize5Count = 0;
  let consolationCount = 0;

  const userNumSet = new Set(numbers);
  const matchesList: any[] = [];

  dataset.forEach(draw => {
    const mainDrawn = draw.result.slice(0, mainCount);
    const mainDrawnSet = new Set(mainDrawn);
    const matchedNumbers = numbers.filter(n => mainDrawnSet.has(n));
    const m = matchedNumbers.length;

    let j1 = 0, j2 = 0, p1 = 0, p2 = 0, p3 = 0, p4 = 0, p5 = 0, pKK = 0;
    let matchedSpecial = false;

    if (product === "power645") {
      if (N === 5) {
        if (m === 5) { j1 += 1; p1 += (universe - 6); }
        else if (m === 4) { p1 += 2; p2 += (universe - 7); }
        else if (m === 3) { p2 += 3; p3 += (universe - 8); }
        else if (m === 2) { p3 += 4; }
      } else {
        j1 = combinationsCountClient(m, 6) * combinationsCountClient(N - m, 0);
        p1 = combinationsCountClient(m, 5) * combinationsCountClient(N - m, 1);
        p2 = combinationsCountClient(m, 4) * combinationsCountClient(N - m, 2);
        p3 = combinationsCountClient(m, 3) * combinationsCountClient(N - m, 3);
      }
    } else if (product === "power655") {
      const bonusBall = draw.result[6];
      const userHasBonus = userNumSet.has(bonusBall);
      matchedSpecial = userHasBonus;

      if (N === 5) {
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
        j1 = combinationsCountClient(m, 6);
        const c5 = combinationsCountClient(m, 5);
        if (userHasBonus && c5 > 0) {
          j2 = c5;
          p1 = c5 * Math.max(0, N - m - 1);
        } else {
          p1 = c5 * (N - m);
        }
        p2 = combinationsCountClient(m, 4) * combinationsCountClient(N - m, 2);
        p3 = combinationsCountClient(m, 3) * combinationsCountClient(N - m, 3);
      }
    } else {
      const specialDrawn = draw.result[5];
      matchedSpecial = Array.isArray(specialNumber)
        ? specialNumber.includes(specialDrawn)
        : specialNumber === specialDrawn;
      const hitSpec = matchedSpecial ? 1 : 0;
      const missSpec = specCount - hitSpec;

      if (N === 4) {
        const remDrawn = 5 - m;
        const remNotDrawn = 31 - remDrawn;
        const count5 = m === 4 ? remDrawn : 0;
        const count4 = m === 4 ? remNotDrawn : m === 3 ? remDrawn : 0;
        const count3 = m === 3 ? remNotDrawn : m === 2 ? remDrawn : 0;
        const countUnder3 = 31 - count5 - count4 - count3;

        j1 += count5 * hitSpec;
        p1 += count5 * missSpec;
        p2 += count4 * hitSpec;
        p3 += count4 * missSpec;
        p4 += count3 * hitSpec;
        p5 += count3 * missSpec;
        pKK += countUnder3 * hitSpec;
      } else {
        const c5 = combinationsCountClient(m, 5) * combinationsCountClient(N - m, 0);
        const c4 = combinationsCountClient(m, 4) * combinationsCountClient(N - m, 1);
        const c3 = combinationsCountClient(m, 3) * combinationsCountClient(N - m, 2);
        const c2 = combinationsCountClient(m, 2) * combinationsCountClient(N - m, 3);
        const c1 = combinationsCountClient(m, 1) * combinationsCountClient(N - m, 4);
        const c0 = combinationsCountClient(m, 0) * combinationsCountClient(N - m, 5);

        j1 += c5 * hitSpec;
        p1 += c5 * missSpec;
        p2 += c4 * hitSpec;
        p3 += c4 * missSpec;
        p4 += c3 * hitSpec;
        p5 += c3 * missSpec;
        pKK += (c2 + c1 + c0) * hitSpec;
      }
    }

    const drawWon =
      j1 * prizeValues.jackpot1 +
      j2 * prizeValues.jackpot2 +
      p1 * prizeValues.prize1 +
      p2 * prizeValues.prize2 +
      p3 * prizeValues.prize3 +
      p4 * prizeValues.prize4 +
      p5 * prizeValues.prize5 +
      pKK * prizeValues.consolation;

    if (drawWon > 0) {
      jackpot1Count += j1;
      jackpot2Count += j2;
      prize1Count += p1;
      prize2Count += p2;
      prize3Count += p3;
      prize4Count += p4;
      prize5Count += p5;
      consolationCount += pKK;
      totalWonVND += drawWon;

      const prizeParts: string[] = [];
      if (j1 > 0) prizeParts.push(`${j1} ${is535 ? "Độc Đắc" : "Jackpot 1"}`);
      if (j2 > 0) prizeParts.push(`${j2} Jackpot 2`);
      if (p1 > 0) prizeParts.push(`${p1} Giải Nhất`);
      if (p2 > 0) prizeParts.push(`${p2} Giải Nhì`);
      if (p3 > 0) prizeParts.push(`${p3} Giải Ba`);
      if (p4 > 0) prizeParts.push(`${p4} Giải Tư`);
      if (p5 > 0) prizeParts.push(`${p5} Giải Năm`);
      if (pKK > 0) prizeParts.push(`${pKK} Giải KK`);

      matchesList.push({
        drawId: draw.id,
        date: draw.date,
        matchedNumbers,
        matchedCount: m,
        matchedSpecial,
        prize: `${prizeParts.join(" + ")} (+${drawWon.toLocaleString("vi-VN")}đ)`,
        breakdown: { jackpot1: j1, jackpot2: j2, prize1: p1, prize2: p2, prize3: p3, prize4: p4, prize5: p5, consolation: pKK },
        totalWonInDrawVND: drawWon
      });
    }
  });

  const netProfitVND = totalWonVND - totalSpentVND;
  const roiPercent = totalSpentVND > 0 ? parseFloat(((netProfitVND / totalSpentVND) * 100).toFixed(2)) : 0;

  return {
    baoType,
    baoNumbers: numbers,
    specialNumber,
    totalSubTickets: subTickets,
    ticketsPerDraw: subTickets,
    ticketPriceVND: ticketCost,
    totalCostPerDrawVND: costPerDraw,
    costPerDraw,
    totalDrawsTested,
    totalDraws: totalDrawsTested,
    totalSpentVND,
    totalWonVND,
    netProfitVND,
    roiPercent,
    winCount: matchesList.length,
    winRatePercent: totalDrawsTested > 0 ? parseFloat(((matchesList.length / totalDrawsTested) * 100).toFixed(2)) : 0,
    jackpotHits: jackpot1Count,
    jackpot2Hits: jackpot2Count,
    firstPrizeHits: prize1Count,
    secondPrizeHits: prize2Count,
    thirdPrizeHits: prize3Count,
    fourthPrizeHits: prize4Count,
    fifthPrizeHits: prize5Count,
    consolationHits: consolationCount,
    hitsSummary: {
      jackpot1Count,
      jackpot2Count,
      prize1Count,
      prize2Count,
      prize3Count,
      prize4Count,
      prize5Count,
      consolationCount
    },
    matches: matchesList.slice(0, 100)
  };
}

async function fetchJsonWithRetry(url: string, options: RequestInit, retries = 2, delayMs = 350): Promise<any> {
  let lastErr: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, options);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, delayMs * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

export const BacktestSimView: React.FC<BacktestSimViewProps> = ({
  product,
  draws = [],
  initialNumbers = DEFAULT_EMPTY_NUMBERS,
  initialSpecial,
  onToast
}) => {
  const is535 = product === "lotto535";
  const maxNum = product === "power645" ? 45 : product === "power655" ? 55 : 35;
  const selectCount = is535 ? 5 : 6;
  const productName = product === "power655" ? "Power 6/55" : product === "power645" ? "Mega 6/45" : "Lotto 5/35";

  // Mode: "backtest" (Lịch sử thật) vs "monte_carlo" (Mô phỏng EV) vs "bao_benchmark" (Đối chiếu chơi Bao)
  const [activeMode, setActiveMode] = useState<"backtest" | "monte_carlo" | "bao_benchmark">("backtest");

  // Backtest states
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>(
    initialNumbers.filter(n => n <= maxNum)
  );
  const [selectedSpecial, setSelectedSpecial] = useState<number | number[] | undefined>(
    is535
      ? typeof initialSpecial === "number" && initialSpecial >= 1 && initialSpecial <= 12
        ? initialSpecial
        : Array.isArray(initialSpecial)
          ? initialSpecial
          : 1
      : undefined
  );
  const [backtestResult, setBacktestResult] = useState<any | null>(null);
  const [isBacktesting, setIsBacktesting] = useState<boolean>(false);
  const [backtestError, setBacktestError] = useState<string | null>(null);

  // Monte Carlo states
  const [simTicketCount, setSimTicketCount] = useState<number>(10);
  const [simDrawsCount, setSimDrawsCount] = useState<number>(5000);
  const [jackpotBillion, setJackpotBillion] = useState<number>(product === "power655" ? 60 : 30);
  const [simResult, setSimResult] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const initialNumsKey = initialNumbers.join(",");
  const initialSpecKey = Array.isArray(initialSpecial) ? initialSpecial.join(",") : String(initialSpecial ?? "");

  // Sync initial numbers
  React.useEffect(() => {
    if (initialNumbers.length >= selectCount - 1) {
      const valid = initialNumbers.filter(n => n <= maxNum);
      setSelectedNumbers(valid);
      let normSpec: number | number[] | undefined = undefined;
      if (is535) {
        if (Array.isArray(initialSpecial)) {
          normSpec = initialSpecial;
        } else {
          normSpec = initialSpecial && (initialSpecial as number) >= 1 && (initialSpecial as number) <= 12 ? initialSpecial : 1;
        }
        setSelectedSpecial(normSpec);
      }
      runBacktest(valid, normSpec);
    }
  }, [product, initialNumsKey, initialSpecKey]);

  const toggleNumber = (n: number) => {
    if (selectedNumbers.includes(n)) {
      setSelectedNumbers(selectedNumbers.filter(num => num !== n));
    } else {
      if (selectedNumbers.length < 18) {
        setSelectedNumbers([...selectedNumbers, n].sort((a, b) => a - b));
      }
    }
  };

  const handlePickRandom = () => {
    const pool = Array.from({ length: maxNum }, (_, i) => i + 1);
    const chosen: number[] = [];
    for (let i = 0; i < selectCount; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool[idx]);
      pool.splice(idx, 1);
    }
    const sorted = chosen.sort((a, b) => a - b);
    setSelectedNumbers(sorted);
    let randSpecial: number | undefined = undefined;
    if (is535) {
      randSpecial = Math.floor(Math.random() * 12) + 1;
      setSelectedSpecial(randSpecial);
    }
    runBacktest(sorted, randSpecial);
  };

  async function runBacktest(nums = selectedNumbers, spec = selectedSpecial) {
    if (nums.length < selectCount - 1) {
      setBacktestError(`Vui lòng chọn đủ tối thiểu ${selectCount - 1} quả bóng.`);
      return;
    }

    setIsBacktesting(true);
    setBacktestError(null);

    try {
      const isBao = nums.length !== selectCount || (is535 && Array.isArray(spec));
      const url = isBao ? `/api/bao-backtest/${product}` : `/api/backtest/${product}`;
      const body = isBao
        ? {
            baoType: "bao" + nums.length,
            numbers: nums,
            specialNumber: is535 ? spec : undefined
          }
        : {
            numbers: nums,
            specialNumber: is535 ? spec : undefined
          };
      const data = await fetchJsonWithRetry(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      setBacktestResult(data);
    } catch (e: any) {
      // Fallback seamlessly to local historical dataset evaluation if network/proxy had a transient fetch error
      if (draws && draws.length > 0) {
        const localData = evaluateBacktestLocally(draws, product, nums, is535 ? spec : undefined);
        setBacktestResult(localData);
      } else {
        setBacktestError("Không thể kết nối máy chủ đối chiếu lịch sử. Vui lòng thử lại sau giây lát.");
      }
    } finally {
      setIsBacktesting(false);
    }
  }

  const handleApplyBaoFromBenchmark = async (prod: "power655" | "power645" | "lotto535", baoType: string) => {
    setActiveMode("backtest");
    onToast(`Đang nạp cấu hình ${baoType.toUpperCase()} và tạo bộ số tối ưu...`);
    try {
      const data = await fetchJsonWithRetry(`/api/bao-generate-optimized/${prod}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baoType,
          specialBaoType: prod === "lotto535" ? "auto" : undefined
        })
      });
      if (data?.baoNumbers) {
        setSelectedNumbers(data.baoNumbers);
        if (prod === "lotto535" && data.specialNumber) {
          setSelectedSpecial(data.specialNumber);
        }
        if (data.backtestResult) {
          setBacktestResult(data.backtestResult);
        } else {
          runBacktest(data.baoNumbers, data.specialNumber);
        }
        onToast(`Đã nạp ${baoType.toUpperCase()} (${data.baoNumbers.length} số) vào hệ thống kiểm thử!`);
      }
    } catch (e) {
      onToast(`Lỗi khi nạp cấu hình Bao`);
    }
  };

  const runMonteCarlo = async () => {
    setIsSimulating(true);
    try {
      const data = await fetchJsonWithRetry(`/api/simulation/${product}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketCount: simTicketCount,
          simulations: simDrawsCount,
          jackpotSizeBillion: jackpotBillion
        })
      });
      setSimResult(data);
    } catch (e) {
      onToast("Lỗi khi chạy mô phỏng Monte Carlo.");
    } finally {
      setIsSimulating(false);
    }
  };

  const formatVND = (val: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Top Selector Banner */}
      <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded-full flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Kiểm Định Hiệu Quả Vé
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-100 flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-400" />
            Kiểm Định Hiệu Quả — {productName}
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Kiểm chứng trực tiếp sức mạnh của bất kỳ bộ vé nào: Đối chiếu với toàn bộ lịch sử mở thưởng thật của Vietlott hoặc chạy mô phỏng xác suất Monte Carlo.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex flex-wrap bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0 gap-1">
          <button
            onClick={() => setActiveMode("backtest")}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeMode === "backtest"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            Đối Chiếu Lịch Sử Thật (Backtest)
          </button>
          <button
            onClick={() => setActiveMode("bao_benchmark")}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeMode === "bao_benchmark"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Đối Chiếu Lưới Bao (6/55 · 6/45 · 5/35)
          </button>
        </div>
      </div>

      {/* MODE 1: HISTORICAL BACKTEST */}
      {activeMode === "backtest" && (
        <div className="space-y-6">
          {/* Ticket Selector Card */}
          <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Target className="h-4 w-4 text-indigo-400" />
                  Chọn Dãy Số Cần Khảo Sát ({selectedNumbers.length}/{selectCount} số chính)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Nhấp chọn các số bên dưới hoặc bấm nút "Chọn Nhanh Ngẫu Nhiên" để kiểm tra.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePickRandom}
                  className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Chọn Nhanh 1 Vé
                </button>
                <button
                  onClick={() => {
                    setSelectedNumbers([]);
                    setBacktestResult(null);
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                >
                  Xóa Hết
                </button>
              </div>
            </div>

            {/* Ball Selection Grid */}
            <div className="grid grid-cols-6 sm:grid-cols-11 md:grid-cols-12 lg:grid-cols-14 gap-2">
              {Array.from({ length: maxNum }, (_, i) => i + 1).map((n) => {
                const isSelected = selectedNumbers.includes(n);
                return (
                  <button
                    key={n}
                    onClick={() => toggleNumber(n)}
                    className={`h-9 rounded-xl font-bold font-mono text-xs flex items-center justify-center transition-all ${
                      isSelected
                        ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/30 scale-105"
                        : "bg-slate-950 border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {n.toString().padStart(2, "0")}
                  </button>
                );
              })}
            </div>

            {/* Special Ball for Lotto 5/35 */}
            {is535 && (
              <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                  Số Đặc Biệt Lotto 5/35 (1 - 12):
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((sn) => (
                    <button
                      key={sn}
                      onClick={() => setSelectedSpecial(sn)}
                      className={`h-8 w-8 rounded-lg font-bold font-mono text-xs transition-all ${
                        selectedSpecial === sn
                          ? "bg-rose-500 text-white shadow-md shadow-rose-500/30 scale-105"
                          : "bg-slate-950 border border-rose-500/20 text-rose-300 hover:border-rose-400"
                      }`}
                    >
                      {sn.toString().padStart(2, "0")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Action Trigger */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => runBacktest()}
                disabled={selectedNumbers.length < selectCount - 1 || isBacktesting}
                className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:opacity-40 disabled:pointer-events-none text-white font-black text-xs rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2"
              >
                {isBacktesting ? (
                  <>
                    <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Đang Quét Toàn Bộ Lịch Sử...
                  </>
                ) : (
                  <>
                    <Target className="h-4 w-4" />
                    Bắt Đầu Đối Chiếu Lịch Sử
                  </>
                )}
              </button>
            </div>
          </div>

          
          {isBacktesting && (
            <div className="p-8 text-center text-indigo-300 bg-indigo-500/10 rounded-xl border border-indigo-500/30 font-bold animate-pulse">
              Hệ thống đang quét toàn bộ dữ liệu lịch sử... Vui lòng chờ vài giây.
            </div>
          )}
          {backtestError && !isBacktesting && (
            <p className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
              {backtestError}
            </p>
          )}
          {/* Results Dashboard */}
          {backtestResult && !isBacktesting && (

            <div className="space-y-6">
              {/* Rule reminder callout */}
              <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl flex items-start gap-3 text-xs text-slate-300">
                <span className="text-amber-400 font-bold">💡 Quy chuẩn trúng thưởng Vietlott:</span>
                <div className="space-y-0.5 text-[11px] text-slate-400">
                  {product === "power655" && (
                    <p>Vé đơn cần <strong className="text-slate-200">trùng từ 3 số</strong> để nhận giải: Giải Ba (trùng 3 số = 50.000đ), Giải Nhì (trùng 4 số = 500.000đ), Giải Nhất (trùng 5 số = 40 triệu), Jackpot 2 (5 số + đặc biệt), Jackpot 1 (6 số). Trùng 1 hoặc 2 số không có thưởng.</p>
                  )}
                  {product === "power645" && (
                    <p>Vé đơn cần <strong className="text-slate-200">trùng từ 3 số</strong> để nhận giải: Giải Ba (trùng 3 số = 30.000đ), Giải Nhì (trùng 4 số = 300.000đ), Giải Nhất (trùng 5 số = 10 triệu), Jackpot (6 số). Trùng 1 hoặc 2 số không có thưởng.</p>
                  )}
                  {product === "lotto535" && (
                    <p>Cơ cấu 7 hạng giải: Độc Đắc (5 chính + 1 ĐB: 6 tỷ+), Giải Nhất (5 chính: 10tr), Giải Nhì (4 chính + 1 ĐB: 5tr), Giải Ba (4 chính: 500k), Giải Tư (3 chính + 1 ĐB: 100k), Giải Năm (3 chính: 30k), Giải Khuyến Khích (1 ĐB: 10k hoàn vé).</p>
                  )}
                </div>
              </div>

              {/* Financial Metrics Summary if available */}
              {(backtestResult.totalSpentVND !== undefined && backtestResult.totalWonVND !== undefined) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Vốn đầu tư</span>
                    <span className="text-base font-bold font-mono text-slate-200">
                      {(backtestResult.totalSpentVND).toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Tổng trúng thưởng</span>
                    <span className="text-base font-bold font-mono text-emerald-300">
                      {(backtestResult.totalWonVND).toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Lợi nhuận ròng</span>
                    <span className={`text-base font-bold font-mono ${((backtestResult.netProfitVND ?? 0) >= 0) ? "text-emerald-400" : "text-rose-400"}`}>
                      {(backtestResult.netProfitVND ?? 0) > 0 ? "+" : ""}{(backtestResult.netProfitVND ?? 0).toLocaleString("vi-VN")} đ
                    </span>
                  </div>
                  <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Tỷ suất ROI</span>
                    <span className={`text-base font-bold font-mono ${((backtestResult.roiPercent ?? 0) >= 0) ? "text-emerald-400" : "text-rose-400"}`}>
                      {(backtestResult.roiPercent ?? 0) > 0 ? "+" : ""}{backtestResult.roiPercent ?? 0}%
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Tổng Kỳ Khảo Sát</span>
                  <span className="text-2xl font-extrabold font-mono text-slate-100 mt-1 block">
                    {backtestResult.totalDraws ?? backtestResult.totalDrawsTested ?? 0}
                  </span>
                </div>

                <div className="bg-amber-500/10 p-4 rounded-xl border border-amber-500/30 text-center">
                  <span className="text-[10px] font-bold text-amber-400 uppercase block">
                    {product === "lotto535" ? "Độc Đắc (5+1 ĐB)" : product === "power645" ? "Jackpot (6 số)" : "Jackpot 1 (6 số)"}
                  </span>
                  <span className="text-2xl font-extrabold font-mono text-amber-300 mt-1 block">
                    {backtestResult.jackpotHits ?? backtestResult.hitsSummary?.jackpot1Count ?? 0}
                  </span>
                </div>

                <div className="bg-rose-500/10 p-4 rounded-xl border border-rose-500/30 text-center">
                  <span className="text-[10px] font-bold text-rose-400 uppercase block">
                    {product === "lotto535" ? "Giải Nhất (5 số)" : product === "power645" ? "Giải Nhất (5 số)" : "Jackpot 2 (5+ĐB)"}
                  </span>
                  <span className="text-2xl font-extrabold font-mono text-rose-300 mt-1 block">
                    {product === "power645" 
                      ? (backtestResult.firstPrizeHits ?? backtestResult.hitsSummary?.prize1Count ?? 0)
                      : product === "lotto535"
                      ? (backtestResult.firstPrizeHits ?? backtestResult.hitsSummary?.prize1Count ?? 0)
                      : (backtestResult.jackpot2Hits ?? backtestResult.hitsSummary?.jackpot2Count ?? 0)}
                  </span>
                </div>

                <div className="bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/30 text-center">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase block">
                    {product === "lotto535" ? "Giải Nhì (4+1 ĐB)" : product === "power645" ? "Giải Nhì (4 số)" : "Giải Nhất (5 số - 40tr)"}
                  </span>
                  <span className="text-2xl font-extrabold font-mono text-emerald-300 mt-1 block">
                    {product === "power645"
                      ? (backtestResult.secondPrizeHits ?? backtestResult.hitsSummary?.prize2Count ?? 0)
                      : product === "lotto535"
                      ? (backtestResult.secondPrizeHits ?? backtestResult.hitsSummary?.prize2Count ?? 0)
                      : (backtestResult.firstPrizeHits ?? backtestResult.hitsSummary?.prize1Count ?? 0)}
                  </span>
                </div>

                <div className="bg-purple-500/10 p-4 rounded-xl border border-purple-500/30 text-center">
                  <span className="text-[10px] font-bold text-purple-400 uppercase block">
                    {product === "lotto535" ? "Giải Ba (4 số - 500k)" : product === "power645" ? "Giải Ba (3 số - 30k)" : "Giải Nhì (4 số - 500k)"}
                  </span>
                  <span className="text-2xl font-extrabold font-mono text-purple-300 mt-1 block">
                    {product === "power645"
                      ? (backtestResult.thirdPrizeHits ?? backtestResult.hitsSummary?.prize3Count ?? 0)
                      : product === "lotto535"
                      ? (backtestResult.thirdPrizeHits ?? backtestResult.hitsSummary?.prize3Count ?? 0)
                      : (backtestResult.secondPrizeHits ?? backtestResult.hitsSummary?.prize2Count ?? 0)}
                  </span>
                </div>

                <div className="bg-sky-500/10 p-4 rounded-xl border border-sky-500/30 text-center">
                  <span className="text-[10px] font-bold text-sky-400 uppercase block">
                    {product === "lotto535" ? "Giải Tư/Năm/KK" : product === "power645" ? "Trúng < 3 số" : "Giải Ba (3 số - 50k)"}
                  </span>
                  <span className="text-2xl font-extrabold font-mono text-sky-300 mt-1 block">
                    {product === "lotto535"
                      ? ((backtestResult.fourthPrizeHits ?? 0) + (backtestResult.fifthPrizeHits ?? 0) + (backtestResult.consolationHits ?? 0))
                      : product === "power645"
                      ? 0
                      : (backtestResult.thirdPrizeHits ?? backtestResult.hitsSummary?.prize3Count ?? 0)}
                  </span>
                </div>
              </div>

              {/* Matches Log List */}
              <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-200">
                    Nhật Ký Các Kỳ Đã Trúng Giải ({backtestResult.matches.length} kỳ)
                  </h4>
                  <span className="text-xs text-slate-400 font-mono">Hiển thị các kỳ có giải từ Giải Ba trở lên</span>
                </div>

                {backtestResult.matches.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center italic">
                    Bộ số này chưa từng trúng từ Giải Ba trở lên trong toàn bộ dữ liệu lịch sử quay.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/60 font-mono text-xs max-h-96 overflow-y-auto">
                    {backtestResult.matches.map((m: any, idx: number) => (
                      <div key={idx} className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-200 mr-2">Kỳ #{m.drawId}</span>
                          <span className="text-slate-400">({m.date})</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">Trùng:</span>
                          <div className="flex gap-1">
                            {m.matchedNumbers.map((n: number) => (
                              <span key={n} className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded font-bold">
                                {n.toString().padStart(2, "0")}
                              </span>
                            ))}
                            {m.matchedSpecial && (
                              <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded font-bold">
                                ĐB
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="font-extrabold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {m.prize || (m.totalWonInDrawVND ? "+" + formatVND(m.totalWonInDrawVND) : "Trúng Giải")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: MONTE CARLO SIMULATION */}
      {activeMode === "monte_carlo" && (
        <div className="space-y-6">
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Play className="h-4 w-4 text-cyan-400" />
                  Mô Phỏng Xác Suất Monte Carlo & Kỳ Vọng EV
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Chạy mô phỏng hàng ngàn kỳ quay ngẫu nhiên theo Định Luật Số Lớn (Law of Large Numbers) để kiểm nghiệm xác suất và tỷ lệ hoàn vốn thực tế.
                </p>
              </div>

              <button
                onClick={runMonteCarlo}
                disabled={isSimulating}
                className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
              >
                {isSimulating ? (
                  <>
                    <div className="h-3.5 w-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    Đang Mô Phỏng...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Bắt Đầu Mô Phỏng
                  </>
                )}
              </button>
            </div>

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">Số Vé Mua Mỗi Kỳ:</label>
                <select
                  value={simTicketCount}
                  onChange={(e) => setSimTicketCount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-200"
                >
                  <option value={5}>5 vé (50.000đ/kỳ)</option>
                  <option value={10}>10 vé (100.000đ/kỳ)</option>
                  <option value={20}>20 vé (200.000đ/kỳ)</option>
                  <option value={50}>50 vé (500.000đ/kỳ)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">Số Kỳ Giả Lập:</label>
                <select
                  value={simDrawsCount}
                  onChange={(e) => setSimDrawsCount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-200"
                >
                  <option value={1000}>1.000 kỳ (~6 năm)</option>
                  <option value={5000}>5.000 kỳ (~32 năm)</option>
                  <option value={10000}>10.000 kỳ (~64 năm)</option>
                  <option value={20000}>20.000 kỳ (~128 năm)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">Ước Lượng Giá Trị Jackpot 1:</label>
                <select
                  value={jackpotBillion}
                  onChange={(e) => setJackpotBillion(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-200"
                >
                  <option value={15}>15 Tỷ VNĐ</option>
                  <option value={30}>30 Tỷ VNĐ</option>
                  <option value={60}>60 Tỷ VNĐ</option>
                  <option value={100}>100 Tỷ VNĐ</option>
                  <option value={200}>200 Tỷ VNĐ</option>
                </select>
              </div>
            </div>

            {/* Simulation Results Output */}
            {simResult && (
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Tổng Chi Phí Mua Vé</span>
                    <span className="text-base font-bold font-mono text-rose-400 mt-1 block">
                      {formatVND(simResult.totalSpentVND)}
                    </span>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Tổng Tiền Trúng Giải</span>
                    <span className="text-base font-bold font-mono text-emerald-400 mt-1 block">
                      {formatVND(simResult.totalWonVND)}
                    </span>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Lợi Nhuận Ròng</span>
                    <span className={`text-base font-bold font-mono mt-1 block ${
                      simResult.netProfitVND >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}>
                      {formatVND(simResult.netProfitVND)}
                    </span>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Tỷ Lệ Hoàn Vốn (ROI)</span>
                    <span className={`text-base font-bold font-mono mt-1 block ${
                      simResult.roiPercent >= 0 ? "text-emerald-400" : "text-amber-300"
                    }`}>
                      {simResult.roiPercent}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                    <span className="text-[10px] text-amber-400 font-bold uppercase block">Jackpot 1</span>
                    <span className="text-xl font-mono font-black text-amber-300 mt-0.5 block">
                      {(simResult?.wins?.jackpot1 ?? simResult?.hits?.jackpot1 ?? 0)} lần
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                    <span className="text-[10px] text-rose-400 font-bold uppercase block">Jackpot 2</span>
                    <span className="text-xl font-mono font-black text-rose-300 mt-0.5 block">
                      {(simResult?.wins?.jackpot2 ?? simResult?.hits?.jackpot2 ?? 0)} lần
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase block">Giải Nhất</span>
                    <span className="text-xl font-mono font-black text-emerald-300 mt-0.5 block">
                      {(simResult?.wins?.prize1 ?? simResult?.hits?.prize1 ?? 0)} lần
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                    <span className="text-[10px] text-purple-400 font-bold uppercase block">Giải Nhì</span>
                    <span className="text-xl font-mono font-black text-purple-300 mt-0.5 block">
                      {(simResult?.wins?.prize2 ?? simResult?.hits?.prize2 ?? 0)} lần
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                    <span className="text-[10px] text-sky-400 font-bold uppercase block">Giải Ba</span>
                    <span className="text-xl font-mono font-black text-sky-300 mt-0.5 block">
                      {(simResult?.wins?.prize3 ?? simResult?.hits?.prize3 ?? 0)} lần
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 3: COMPREHENSIVE BAO BENCHMARK MATRIX */}
      {activeMode === "bao_benchmark" && (
        <BaoBenchmarkMatrixView 
          initialProduct={product === "power645" || product === "lotto535" ? product : "power655"} 
          onApplyBaoToBacktest={handleApplyBaoFromBenchmark} 
        />
      )}
    </div>
  );
};
