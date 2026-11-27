import React, { useState, useEffect, useMemo } from "react";
import {
  TrendingUp,
  Sparkles,
  RefreshCw,
  Clock,
  Flame,
  Snowflake,
  BarChart2,
  Zap,
  CheckCircle2,
  Play,
  Calendar,
  Layers,
  ChevronRight,
  TrendingDown,
  Percent,
  Calculator,
  Search,
  ChevronLeft
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Bingo18Stats,
  Bingo18DrawDetail,
  Bingo18BallStat,
  Bingo18SumStat,
  SyncEngineStatus
} from "../types";

interface Bingo18ViewProps {
  onSyncRequested?: () => void;
}

interface BacktestState {
  betType: "big" | "small" | "draw" | "odd" | "even" | "sum" | "single" | "double" | "triple_any" | "triple_exact";
  betValue: number;
  baseBetVND: number;
  strategy: "flat" | "martingale" | "fibonacci";
  limitDraws: number;
}

export function Bingo18View({ onSyncRequested }: Bingo18ViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<"stats" | "advisor" | "backtest" | "history">("stats");
  const [stats, setStats] = useState<Bingo18Stats | null>(null);
  const [advisorData, setAdvisorData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [countdownText, setCountdownText] = useState<string>("Đang tính...");
  const [historySearch, setHistorySearch] = useState<string>("");
  const [historyPage, setHistoryPage] = useState<number>(1);

  // Backtest State
  const [backtestConfig, setBacktestConfig] = useState<BacktestState>({
    betType: "big",
    betValue: 10,
    baseBetVND: 10000,
    strategy: "flat",
    limitDraws: 100
  });
  const [backtestResult, setBacktestResult] = useState<any>(null);
  const [isBacktesting, setIsBacktesting] = useState<boolean>(false);

  // Fetch initial stats & advisor
  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsRes, advisorRes] = await Promise.all([
        fetch("/api/bingo18/stats"),
        fetch("/api/bingo18/advisor")
      ]);

      if (statsRes.ok) {
        const statsJson = await statsRes.json();
        setStats(statsJson);
      }
      if (advisorRes.ok) {
        const advisorJson = await advisorRes.json();
        setAdvisorData(advisorJson);
      }
    } catch (e) {
      console.error("Failed to load Bingo 18 data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    runBacktest(backtestConfig);
  }, []);

  // Countdown timer for 6-minute draws
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const vnTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
      const h = vnTime.getHours();
      const m = vnTime.getMinutes();
      const s = vnTime.getSeconds();

      const totalMin = h * 60 + m;
      const startMin = 6 * 60; // 06:00
      const endMin = 21 * 60 + 54; // 21:54

      if (totalMin < startMin) {
        const diffSecs = (startMin - totalMin) * 60 - s;
        const diffH = Math.floor(diffSecs / 3600);
        const diffM = Math.floor((diffSecs % 3600) / 60);
        setCountdownText(`Kỳ đầu tiên lúc 06:00 (còn ${diffH}h ${diffM}p)`);
      } else if (totalMin > endMin) {
        setCountdownText("Đã kết thúc kỳ quay hôm nay (Hẹn gặp lại lúc 06:00 mai)");
      } else {
        const elapsedSinceStart = totalMin - startMin;
        const nextDrawIdx = Math.floor(elapsedSinceStart / 6) + 1;
        const nextTotalMin = startMin + nextDrawIdx * 6;
        const nextH = Math.floor(nextTotalMin / 60).toString().padStart(2, "0");
        const nextM = (nextTotalMin % 60).toString().padStart(2, "0");
        
        const remSecs = (nextTotalMin - totalMin) * 60 - s;
        const remM = Math.floor(remSecs / 60);
        const remS = remSecs % 60;
        setCountdownText(`Kỳ #${nextDrawIdx + 183000} lúc ${nextH}:${nextM} (Còn ${remM}p ${remS.toString().padStart(2, "0")}s)`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  // Run backtest
  const runBacktest = async (cfg: BacktestState) => {
    setIsBacktesting(true);
    try {
      const res = await fetch("/api/bingo18/backtest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg)
      });
      if (res.ok) {
        const data = await res.json();
        setBacktestResult(data);
      }
    } catch (e) {
      console.error("Backtest error:", e);
    } finally {
      setIsBacktesting(false);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await fetch("/api/sync-data", { method: "POST" });
      await loadData();
      if (onSyncRequested) onSyncRequested();
    } catch (e) {
      console.error("Sync error:", e);
    } finally {
      setIsSyncing(false);
    }
  };

  // Filtered History
  const filteredHistory = useMemo(() => {
    if (!stats || !stats.recentRoadMap) return [];
    if (!historySearch.trim()) return stats.recentRoadMap;
    const term = historySearch.toLowerCase().trim();
    return stats.recentRoadMap.filter(d => 
      d.id.toLowerCase().includes(term) ||
      d.period.toLowerCase().includes(term) ||
      d.date.includes(term) ||
      d.sum.toString() === term ||
      d.bigSmall.toLowerCase().includes(term)
    );
  }, [stats, historySearch]);

  const pagedHistory = useMemo(() => {
    const start = (historyPage - 1) * 15;
    return filteredHistory.slice(start, start + 15);
  }, [filteredHistory, historyPage]);

  const totalHistoryPages = Math.ceil(filteredHistory.length / 15) || 1;

  if (isLoading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
        <p className="font-medium text-slate-700">Đang phân tích dữ liệu thuật toán Bingo 18...</p>
        <p className="text-xs text-slate-400 mt-1">Tính toán phân phối Gauss, cầu bệt và ma trận tỷ lệ thưởng</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner: Bingo 18 Live Status & Next Draw */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-5 text-white shadow-lg border border-emerald-800/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                <Zap className="w-3.5 h-3.5 mr-1 animate-pulse text-amber-400" />
                Quay Nhanh 6 Phút / Kỳ (159 kỳ/ngày)
              </span>
              <span className="text-xs text-emerald-200/70 font-mono">06:00 - 21:54 hàng ngày</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-white">
              Vietlott Bingo 18 - Trí Tuệ Xác Suất & Soi Cầu Động
            </h2>
            <p className="text-emerald-100/80 text-sm mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>{countdownText}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Đang đồng bộ..." : "Đồng Bộ Ngay"}
            </button>
          </div>
        </div>

        {/* Quick Highlights Bar */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-emerald-800/60 text-xs">
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-2.5 border border-white/10">
              <span className="text-emerald-300/80 block">Tổng số kỳ đã lưu</span>
              <span className="text-lg font-bold text-white font-mono">{stats.totalDraws} kỳ</span>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-2.5 border border-white/10">
              <span className="text-emerald-300/80 block">Cầu Hiện Tại</span>
              <span className="text-lg font-bold text-amber-300">
                {stats.bigSmallStats.currentStreak.type === "Lon" ? "Lớn" : stats.bigSmallStats.currentStreak.type === "Nho" ? "Nhỏ" : "Hòa"} ({stats.bigSmallStats.currentStreak.count} kỳ)
              </span>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-2.5 border border-white/10">
              <span className="text-emerald-300/80 block">Số Đơn Nóng Nhất</span>
              <span className="text-lg font-bold text-rose-300">
                Bóng {stats.ballStats.find(b => b.hotCold === "hot")?.number || "3"} ({stats.ballStats.find(b => b.hotCold === "hot")?.percentage || "18.5"}%)
              </span>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-2.5 border border-white/10">
              <span className="text-emerald-300/80 block">Tổng Điểm Gần Nhất</span>
              <span className="text-lg font-bold text-emerald-300 font-mono">
                {stats.latestDraw ? `Tổng ${stats.latestDraw.sum} [${stats.latestDraw.result.join("-")}]` : "--"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 bg-white rounded-xl p-1.5 shadow-sm overflow-x-auto gap-1">
        <button
          onClick={() => setActiveSubTab("stats")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeSubTab === "stats"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          Bảng Thống Kê & Cầu Kèo
        </button>

        <button
          onClick={() => setActiveSubTab("advisor")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeSubTab === "advisor"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          Trợ Lý Chiến Thuật AI
        </button>

        <button
          onClick={() => setActiveSubTab("backtest")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeSubTab === "backtest"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Calculator className="w-4 h-4" />
          Kiểm Thử Chiến Thuật (Backtest)
        </button>

        <button
          onClick={() => setActiveSubTab("history")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
            activeSubTab === "history"
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Calendar className="w-4 h-4" />
          Lịch Sử Kỳ Quay Chi Tiết
        </button>
      </div>

      {/* Tab 1: Statistics & Road Map */}
      {activeSubTab === "stats" && stats && (
        <div className="space-y-6">
          {/* Section: Cầu Lớn / Hòa / Nhỏ Road Map Matrix */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Ma Trận Soi Cầu Lớn - Hòa - Nhỏ (50 Kỳ Gần Nhất)
                </h3>
                <p className="text-xs text-slate-500">
                  Phân tích nhịp cầu bệt, cầu đảo và tỷ lệ phân phối thực tế so với lý thuyết xác suất
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium">
                  <span className="w-2 h-2 rounded-full bg-blue-500" /> Nhỏ (3-9): {stats.bigSmallStats.small.percentage}% (Lý thuyết: 37.5%)
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> Hòa (10-11): {stats.bigSmallStats.draw.percentage}% (Lý thuyết: 25.0%)
                </span>
                <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full font-medium">
                  <span className="w-2 h-2 rounded-full bg-rose-500" /> Lớn (12-18): {stats.bigSmallStats.big.percentage}% (Lý thuyết: 37.5%)
                </span>
              </div>
            </div>

            {/* Visual Bead Road Map Grid */}
            <div className="overflow-x-auto pb-2">
              <div className="flex gap-1.5 min-w-[700px]">
                {stats.recentRoadMap.slice(0, 40).map((draw, idx) => {
                  const isBig = draw.bigSmall === "Lon";
                  const isSmall = draw.bigSmall === "Nho";
                  const isDraw = draw.bigSmall === "Hoa";

                  const bgClass = isBig
                    ? "bg-rose-500 text-white border-rose-600"
                    : isSmall
                    ? "bg-blue-500 text-white border-blue-600"
                    : "bg-amber-400 text-slate-900 border-amber-500";

                  return (
                    <div
                      key={draw.id + idx}
                      className="flex-1 flex flex-col items-center gap-1 p-2 bg-slate-50 rounded-xl border border-slate-100 text-center hover:bg-slate-100 transition-colors"
                      title={`Kỳ #${draw.id} (${draw.period}) - Kết quả: ${draw.result.join("-")} - Tổng: ${draw.sum} (${draw.bigSmall})`}
                    >
                      <span className="text-[10px] text-slate-400 font-mono">{draw.period}</span>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-sm border ${bgClass}`}>
                        {isBig ? "L" : isSmall ? "N" : "H"}
                      </div>
                      <span className="text-[11px] font-bold text-slate-700 font-mono">{draw.sum}</span>
                      <div className="text-[9px] text-slate-400 font-mono">
                        {draw.result.join("")}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Streak Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-500">Chuỗi Cực Đại Lớn (Max Streak):</span>
                <p className="text-sm font-bold text-rose-600">{stats.bigSmallStats.maxStreak.big} kỳ liên tiếp</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-500">Chuỗi Cực Đại Nhỏ (Max Streak):</span>
                <p className="text-sm font-bold text-blue-600">{stats.bigSmallStats.maxStreak.small} kỳ liên tiếp</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-500">Tỷ lệ Lẻ / Chẵn Tổng:</span>
                <p className="text-sm font-bold text-slate-800">{stats.oddEvenStats.odd.percentage}% Lẻ / {stats.oddEvenStats.even.percentage}% Chẵn</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-slate-500">Tần Suất Bão (3 Số Giống):</span>
                <p className="text-sm font-bold text-purple-600">{stats.matchingStats.triple.percentage}% ({stats.matchingStats.triple.count} kỳ)</p>
              </div>
            </div>
          </div>

          {/* Section: 6 Ball Distribution & 16 Sum Payout Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 6 Ball Frequency Cards */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-500" />
                  Thống Kê 6 Quả Bóng Đơn (1 đến 6)
                </h3>
                <p className="text-xs text-slate-500">Tần suất xuất hiện, số lần nổ cặp, nổ bão và số kỳ chưa về (Gan)</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {stats.ballStats.map((ball) => {
                  const isHot = ball.hotCold === "hot";
                  const isCold = ball.hotCold === "cold";

                  return (
                    <div
                      key={ball.number}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isHot
                          ? "bg-rose-50/70 border-rose-200"
                          : isCold
                          ? "bg-blue-50/70 border-blue-200"
                          : "bg-slate-50 border-slate-100"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-bold text-base flex items-center justify-center shadow-sm">
                          {ball.number}
                        </div>
                        {isHot ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white flex items-center gap-1">
                            <Flame className="w-3 h-3" /> NÓNG
                          </span>
                        ) : isCold ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500 text-white flex items-center gap-1">
                            <Snowflake className="w-3 h-3" /> LẠNH
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400">Ổn định</span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Xuất hiện:</span>
                          <span className="font-bold text-slate-900">{ball.totalCount} lần ({ball.percentage}%)</span>
                        </div>
                        <div className="flex justify-between text-slate-500 text-[11px]">
                          <span>Ra Cặp (2x):</span>
                          <span className="font-semibold text-slate-700">{ball.doubleCount} kỳ</span>
                        </div>
                        <div className="flex justify-between text-slate-500 text-[11px]">
                          <span>Ra Bão (3x):</span>
                          <span className="font-semibold text-purple-600">{ball.tripleCount} kỳ</span>
                        </div>
                        <div className="flex justify-between text-slate-500 text-[11px]">
                          <span>Chưa về (Gan):</span>
                          <span className={`font-semibold ${ball.drawsAgo >= 7 ? "text-rose-600 font-bold" : "text-slate-700"}`}>
                            {ball.drawsAgo} kỳ
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 16 Sum Totals & Payout Multiplier Matrix */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Percent className="w-4 h-4 text-emerald-600" />
                    Bảng 16 Tổng Điểm (3 đến 18) & Hệ Số Thưởng
                  </h3>
                  <p className="text-xs text-slate-500">Tỷ lệ thưởng lên tới x120 lần, xác suất thực tế & kỳ vọng EV</p>
                </div>
              </div>

              <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider sticky top-0">
                    <tr>
                      <th className="p-2.5 rounded-l-lg">Tổng</th>
                      <th className="p-2.5">Thưởng</th>
                      <th className="p-2.5">Thực Tế</th>
                      <th className="p-2.5">Lý Thuyết</th>
                      <th className="p-2.5">Giá Trị EV</th>
                      <th className="p-2.5 rounded-r-lg">Chưa Về</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.sumStats.map((sumStat) => {
                      const isHighEV = sumStat.expectedValue > -0.2;
                      return (
                        <tr key={sumStat.sum} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-2 font-bold font-mono text-slate-900">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-100 border border-slate-200">
                              {sumStat.sum}
                            </span>
                          </td>
                          <td className="p-2">
                            <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                              x{sumStat.payoutMultiplier}
                            </span>
                          </td>
                          <td className="p-2 font-semibold text-slate-700">{sumStat.percentage}% ({sumStat.count})</td>
                          <td className="p-2 text-slate-500">{sumStat.theoreticalProb}%</td>
                          <td className="p-2">
                            <span className={`font-semibold ${isHighEV ? "text-emerald-600" : "text-slate-500"}`}>
                              {sumStat.expectedValue >= 0 ? `+${sumStat.expectedValue}` : sumStat.expectedValue}
                            </span>
                          </td>
                          <td className="p-2 font-mono text-slate-600">
                            {sumStat.drawsAgo === 0 ? (
                              <span className="text-emerald-600 font-bold">Kỳ vừa rồi</span>
                            ) : (
                              `${sumStat.drawsAgo} kỳ`
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: AI Advisor */}
      {activeSubTab === "advisor" && advisorData && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-2xl p-6 text-white border border-indigo-900/50 shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Thuật Toán Dự Đoán Động & Hồi Quy Gauss
              </span>
            </div>
            <h3 className="text-xl font-bold">Tín Hiệu Đột Phá Cho Kỳ Quay Kế Tiếp</h3>
            <p className="text-slate-300 text-sm mt-1">
              Phân tích đa chiều dựa trên quy luật bù trừ xác suất, chuỗi bệt cực hạn và tín hiệu lệch chuẩn.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {advisorData.adviceList.map((item: any, idx: number) => {
              const isReversal = item.type === "reversal";
              const isMomentum = item.type === "momentum";
              const isValue = item.type === "value_bet";

              return (
                <div
                  key={item.id + idx}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                        {item.category}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.confidence >= 80 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        Độ tin cậy {item.confidence}%
                      </span>
                    </div>

                    <h4 className="text-base font-bold text-slate-800">{item.title}</h4>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-xs text-slate-500 block mb-1">Chiến thuật khuyến nghị:</span>
                      <p className="text-sm font-bold text-emerald-700">{item.recommendation}</p>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{item.rationale}</p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500">Thưởng: <strong className="text-slate-800">{item.expectedReturn}</strong></span>
                      <span className="text-slate-500">Rủi ro: <strong className="text-slate-800">{item.riskLevel}</strong></span>
                    </div>

                    <button
                      onClick={() => {
                        setActiveSubTab("backtest");
                        if (item.category.includes("Lớn")) {
                          setBacktestConfig(prev => ({ ...prev, betType: "big" }));
                        } else if (item.category.includes("Số Đơn")) {
                          setBacktestConfig(prev => ({ ...prev, betType: "single", betValue: advisorData.summary.hotBalls[0] || 3 }));
                        } else if (item.category.includes("Tổng")) {
                          setBacktestConfig(prev => ({ ...prev, betType: "sum", betValue: advisorData.summary.recommendedSum || 10 }));
                        }
                      }}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
                    >
                      Thử nghiệm ngay <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Historical Strategy Backtest */}
      {activeSubTab === "backtest" && (
        <div className="space-y-6">
          {/* Backtest Control Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-emerald-600" />
                Cấu Hình Kiểm Thử Chiến Thuật Trên Dữ Liệu Lịch Sử Thực Tế
              </h3>
              <p className="text-xs text-slate-500">Mô phỏng chính xác tiền thắng/thua, tỷ suất ROI và vẽ biểu đồ tăng trưởng vốn</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {/* Bet Type */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Loại Cửa Cược</label>
                <select
                  value={backtestConfig.betType}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setBacktestConfig(prev => ({ ...prev, betType: val }));
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium"
                >
                  <option value="big">Cửa [Lớn] (Tổng 12-18) - Thưởng x1.5</option>
                  <option value="small">Cửa [Nhỏ] (Tổng 3-9) - Thưởng x1.5</option>
                  <option value="draw">Cửa [Hòa] (Tổng 10-11) - Thưởng x2.0</option>
                  <option value="odd">Cửa [Tổng Lẻ] - Thưởng x2.0</option>
                  <option value="even">Cửa [Tổng Chẵn] - Thưởng x2.0</option>
                  <option value="sum">Đoán Tổng Điểm Chính Xác (x4.4 - x120)</option>
                  <option value="single">Bao Số Đơn (1 số: x1.2, 2 số: x2.4, 3 số: x3.6)</option>
                  <option value="double">Cặp Trùng 2 Số (Thưởng x7.5)</option>
                  <option value="triple_any">Bão Bất Kỳ (3 số giống nhau) - Thưởng x20</option>
                  <option value="triple_exact">Bão Chính Xác (111..666) - Thưởng x120</option>
                </select>
              </div>

              {/* Specific Value if needed */}
              {(backtestConfig.betType === "sum" || backtestConfig.betType === "single" || backtestConfig.betType === "double" || backtestConfig.betType === "triple_exact") && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">
                    {backtestConfig.betType === "sum" ? "Chọn Tổng (3-18)" : "Chọn Con Số (1-6)"}
                  </label>
                  <select
                    value={backtestConfig.betValue}
                    onChange={(e) => setBacktestConfig(prev => ({ ...prev, betValue: parseInt(e.target.value, 10) }))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium"
                  >
                    {backtestConfig.betType === "sum" ? (
                      Array.from({ length: 16 }, (_, i) => i + 3).map(s => (
                        <option key={s} value={s}>Tổng {s}</option>
                      ))
                    ) : (
                      [1, 2, 3, 4, 5, 6].map(n => (
                        <option key={n} value={n}>Số {n} {backtestConfig.betType === "double" ? `(Cặp ${n}${n})` : backtestConfig.betType === "triple_exact" ? `(Bão ${n}${n}${n})` : ""}</option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Strategy */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Quản Lý Vốn</label>
                <select
                  value={backtestConfig.strategy}
                  onChange={(e) => setBacktestConfig(prev => ({ ...prev, strategy: e.target.value as any }))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium"
                >
                  <option value="flat">Cược Đều Tay (Flat 10.000 đ/kỳ)</option>
                  <option value="martingale">Gấp Thếp Martingale (x2 sau mỗi lần thua)</option>
                  <option value="fibonacci">Dãy Số Fibonacci (Quản lý vốn bền vững)</option>
                </select>
              </div>

              {/* Sample Size */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Số Kỳ Kiểm Thử</label>
                <select
                  value={backtestConfig.limitDraws}
                  onChange={(e) => setBacktestConfig(prev => ({ ...prev, limitDraws: parseInt(e.target.value, 10) }))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium"
                >
                  <option value={50}>50 kỳ gần nhất</option>
                  <option value={100}>100 kỳ gần nhất</option>
                  <option value={200}>200 kỳ gần nhất</option>
                  <option value={500}>500 kỳ gần nhất</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => runBacktest(backtestConfig)}
                disabled={isBacktesting}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {isBacktesting ? "Đang chạy kiểm thử..." : "Chạy Kiểm Thử Ngay"}
              </button>
            </div>
          </div>

          {/* Backtest Results Display */}
          {backtestResult && (
            <div className="space-y-6">
              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                  <span className="text-xs text-slate-500">Tổng Số Vốn Chi</span>
                  <p className="text-lg font-bold text-slate-800 font-mono mt-1">
                    {backtestResult.totalSpentVND.toLocaleString("vi-VN")} đ
                  </p>
                  <span className="text-[11px] text-slate-400 font-mono">{backtestResult.totalDrawsTested} kỳ kiểm thử</span>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                  <span className="text-xs text-slate-500">Tổng Tiền Trúng Thưởng</span>
                  <p className="text-lg font-bold text-emerald-600 font-mono mt-1">
                    {backtestResult.totalWonVND.toLocaleString("vi-VN")} đ
                  </p>
                  <span className="text-[11px] text-slate-400 font-mono">Tỷ lệ thắng: {backtestResult.winRatePercent}%</span>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                  <span className="text-xs text-slate-500">Lợi Nhuận Ròng (P&L)</span>
                  <p className={`text-lg font-bold font-mono mt-1 ${
                    backtestResult.netProfitVND >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}>
                    {backtestResult.netProfitVND >= 0 ? "+" : ""}{backtestResult.netProfitVND.toLocaleString("vi-VN")} đ
                  </p>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {backtestResult.winCount} thắng / {backtestResult.lossCount} thua
                  </span>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                  <span className="text-xs text-slate-500">Tỷ Suất ROI</span>
                  <p className={`text-lg font-bold font-mono mt-1 ${
                    backtestResult.roiPercent >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}>
                    {backtestResult.roiPercent >= 0 ? "+" : ""}{backtestResult.roiPercent}%
                  </p>
                  <span className="text-[11px] text-slate-400 font-mono">Chuỗi thắng max: {backtestResult.maxWinStreak} kỳ</span>
                </div>
              </div>

              {/* Round-by-Round Timeline Table */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
                <h4 className="text-sm font-bold text-slate-800">Chi Tiết Từng Kỳ Quay Trong Lịch Sử</h4>

                <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 text-[11px] sticky top-0">
                      <tr>
                        <th className="p-2.5 rounded-l-lg">Kỳ Quay</th>
                        <th className="p-2.5">Thời Gian</th>
                        <th className="p-2.5">Kết Quả (3 Số)</th>
                        <th className="p-2.5">Tổng</th>
                        <th className="p-2.5">Tiền Cược</th>
                        <th className="p-2.5">Trúng Thưởng</th>
                        <th className="p-2.5">Lãi Tích Lũy</th>
                        <th className="p-2.5 rounded-r-lg">Trạng Thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {backtestResult.timeline.slice(0, 60).map((t: any) => (
                        <tr key={t.drawId} className="hover:bg-slate-50/80">
                          <td className="p-2 font-mono font-bold text-slate-700">#{t.drawId}</td>
                          <td className="p-2 text-slate-500 font-mono">{t.date} {t.period}</td>
                          <td className="p-2">
                            <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded font-mono">
                              {t.result.join(" - ")}
                            </span>
                          </td>
                          <td className="p-2 font-bold font-mono text-slate-800">{t.sum}</td>
                          <td className="p-2 font-mono text-slate-600">{t.betCost.toLocaleString("vi-VN")} đ</td>
                          <td className="p-2 font-mono text-emerald-600 font-semibold">{t.wonAmount.toLocaleString("vi-VN")} đ</td>
                          <td className={`p-2 font-mono font-bold ${
                            t.cumulativeProfit >= 0 ? "text-emerald-600" : "text-rose-600"
                          }`}>
                            {t.cumulativeProfit >= 0 ? "+" : ""}{t.cumulativeProfit.toLocaleString("vi-VN")} đ
                          </td>
                          <td className="p-2">
                            {t.isWin ? (
                              <span className="inline-flex items-center text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                TRÚNG
                              </span>
                            ) : (
                              <span className="inline-flex items-center text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium text-[10px]">
                                KHÔNG
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Detailed History Table */}
      {activeSubTab === "history" && stats && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Tra Cứu Lịch Sử Kỳ Quay Bingo 18
              </h3>
              <p className="text-xs text-slate-500">Tổng hợp toàn bộ 159 kỳ quay mỗi ngày</p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm theo kỳ, giờ, tổng..."
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setHistoryPage(1);
                }}
                className="pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-3 rounded-l-lg">Kỳ Quay</th>
                  <th className="p-3">Ngày & Giờ</th>
                  <th className="p-3">Kết Quả (3 Số)</th>
                  <th className="p-3">Tổng</th>
                  <th className="p-3">Lớn / Hòa / Nhỏ</th>
                  <th className="p-3">Lẻ / Chẵn</th>
                  <th className="p-3 rounded-r-lg">Kiểu Trùng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedHistory.map((draw) => {
                  const isBig = draw.bigSmall === "Lon";
                  const isSmall = draw.bigSmall === "Nho";
                  const isDraw = draw.bigSmall === "Hoa";

                  return (
                    <tr key={draw.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono font-bold text-slate-900">#{draw.id}</td>
                      <td className="p-3 text-slate-600 font-mono">{draw.date} lúc {draw.period}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          {draw.result.map((num, i) => (
                            <span
                              key={i}
                              className="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold font-mono flex items-center justify-center shadow-xs text-xs"
                            >
                              {num}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3 font-bold font-mono text-slate-800">{draw.sum}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                          isBig
                            ? "bg-rose-50 text-rose-700"
                            : isSmall
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-700"
                        }`}>
                          {isBig ? "Lớn (12-18)" : isSmall ? "Nhỏ (3-9)" : "Hòa (10-11)"}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-slate-600">
                        {draw.oddEven === "Chan" ? "Chẵn" : "Lẻ"}
                      </td>
                      <td className="p-3">
                        {draw.matchingType === "triple" ? (
                          <span className="bg-purple-100 text-purple-700 font-bold px-2 py-0.5 rounded-full text-[10px]">
                            Bão [{draw.matchedTriple}-{draw.matchedTriple}-{draw.matchedTriple}]
                          </span>
                        ) : draw.matchingType === "double" ? (
                          <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-full text-[10px]">
                            Cặp [{draw.matchedPair}-{draw.matchedPair}]
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">3 số khác nhau</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              Trang {historyPage} / {totalHistoryPages} ({filteredHistory.length} kỳ quay)
            </span>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setHistoryPage(p => Math.max(1, p - 1))}
                disabled={historyPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setHistoryPage(p => Math.min(totalHistoryPages, p + 1))}
                disabled={historyPage === totalHistoryPages}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
