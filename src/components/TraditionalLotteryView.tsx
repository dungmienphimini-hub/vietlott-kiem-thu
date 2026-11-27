import React, { useState, useEffect } from "react";
import { 
  TraditionalRegion, 
  TraditionalDashboardResponse, 
  TraditionalTicketPrediction,
  TraditionalCheckerResult,
  TraditionalDraw
} from "../types";
import { 
  Sparkles, 
  Search, 
  Copy, 
  CheckCircle2, 
  RefreshCw, 
  Flame, 
  Snowflake, 
  TrendingUp, 
  Award, 
  Layers, 
  Sliders, 
  Zap, 
  Calendar, 
  ShieldCheck, 
  Info, 
  Grid, 
  Hash, 
  Check, 
  ArrowRight,
  HelpCircle,
  Clock,
  Activity,
  Compass,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Scale
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface TraditionalLotteryViewProps {
  onToast?: (msg: string) => void;
}

export const TraditionalLotteryView: React.FC<TraditionalLotteryViewProps> = ({ onToast }) => {
  const [region, setRegion] = useState<TraditionalRegion>("xsmn");
  const [data, setData] = useState<TraditionalDashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // 3 Consolidated Pillars:
  // Pillar 1: "predictor" (Săn Vé Bậc Thang 2D -> 3D -> Giải ĐB)
  // Pillar 2: "pascal" | "head_tail" | "gan" | "trend_radar" (Soi Cầu & Phân Tích)
  // Pillar 3: "checker_history" (Dò Vé & Bảng Kết Quả)
  const [activeTab, setActiveTab] = useState<"predictor" | "pascal" | "head_tail" | "gan" | "trend_radar" | "checker" | "history">("predictor");

  // Predictor settings & 2D Tail Anchor Lock
  const [ticketCount, setTicketCount] = useState<number>(6);
  const [lockedTail, setLockedTail] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [customTickets, setCustomTickets] = useState<TraditionalTicketPrediction[]>([]);

  // Ticket Checker state
  const [checkTicketNumber, setCheckTicketNumber] = useState<string>("");
  const [selectedDrawId, setSelectedDrawId] = useState<string>("");
  const [checkResult, setCheckResult] = useState<TraditionalCheckerResult | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Fetch Dashboard data
  const fetchDashboard = async (targetRegion: TraditionalRegion) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/traditional/dashboard/${targetRegion}`);
      if (!res.ok) throw new Error("Không thể tải dữ liệu vé số truyền thống");
      const json: TraditionalDashboardResponse = await res.json();
      setData(json);
      setCustomTickets(json.predictedTickets);
      setSelectedDrawId(json.latestDraw.id);
    } catch (e: any) {
      setError(e.message || "Lỗi khi tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(region);
  }, [region]);

  // Live Sync latest draws from web
  const handleSyncLive = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/traditional/sync-live", { method: "POST" });
      if (!res.ok) throw new Error("Không thể đồng bộ dữ liệu vé số trực tiếp");
      const json = await res.json();
      if (onToast) onToast(`🟢 ${json.message || "Đã đồng bộ kết quả vé số truyền thống mới nhất!"}`);
      await fetchDashboard(region);
    } catch (e: any) {
      if (onToast) onToast(`❌ Lỗi đồng bộ: ${e.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Generate new tickets with optional locked 2D tail anchor
  const handleGenerateTickets = async (overrideTail?: string) => {
    setIsGenerating(true);
    try {
      const tailToUse = overrideTail !== undefined ? overrideTail : lockedTail;
      const res = await fetch("/api/traditional/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, count: ticketCount, lockedTail: tailToUse || undefined })
      });
      if (!res.ok) throw new Error("Không thể tạo dàn vé mới");
      const json = await res.json();
      setCustomTickets(json.tickets);
      if (onToast) {
        onToast(
          tailToUse
            ? `🎯 Đã tạo dàn ${json.tickets.length} vé Bậc Thang khóa đuôi Mỏ Neo [${tailToUse}]!`
            : `🎯 Đã sinh ${json.tickets.length} vé số truyền thống theo Chiến Thuật Bậc Thang (2D → 3 Càng → Giải ĐB)!`
        );
      }
    } catch (e: any) {
      if (onToast) onToast(`❌ Lỗi: ${e.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Check ticket
  const handleCheckTicket = async (numToCheck?: string) => {
    const num = (numToCheck || checkTicketNumber).trim();
    if (!num) {
      if (onToast) onToast("⚠️ Vui lòng nhập dãy số vé cần dò");
      return;
    }
    setIsChecking(true);
    try {
      const res = await fetch("/api/traditional/check-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketNumber: num, region, drawId: selectedDrawId })
      });
      if (!res.ok) throw new Error("Không thể dò kết quả vé số");
      const json: TraditionalCheckerResult = await res.json();
      setCheckResult(json);
      if (json.totalWonVND > 0) {
        if (onToast) onToast(`🎉 Chúc mừng! Vé ${num} trúng thưởng ${json.totalWonVND.toLocaleString("vi-VN")} đ!`);
      } else {
        if (onToast) onToast(`Vé ${num} chưa trúng thưởng trong kỳ này. Chúc bạn may mắn lần sau!`);
      }
    } catch (e: any) {
      if (onToast) onToast(`❌ Lỗi dò vé: ${e.message}`);
    } finally {
      setIsChecking(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    if (onToast) onToast(`📋 Đã sao chép vé: ${text}`);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (loading && !data) {
    return (
      <div className="py-24 text-center space-y-4">
        <RefreshCw className="h-10 w-10 text-amber-400 animate-spin mx-auto" />
        <p className="text-slate-300 font-medium text-sm">
          Đang quét kho dữ liệu Vé Số Truyền Thống & tính toán ma trận Đầu - Đuôi, Cầu Pascal...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center bg-slate-900 border border-rose-500/40 rounded-2xl space-y-4">
        <p className="text-rose-400 text-sm font-bold">Không thể tải dữ liệu Vé Số Truyền Thống</p>
        <button
          onClick={() => fetchDashboard(region)}
          className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
        >
          Thử Lại
        </button>
      </div>
    );
  }

  const { latestDraw, headTailMatrix, topGanNumbers, topHotNumbers, pascalBridge, recentDraws, totalDraws } = data;
  const is5D = region === "xsmb";

  return (
    <div className="space-y-6">
      {/* Header Banner & Region Switcher */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/20 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-1.5">
              <Sparkles className="h-4 w-4" />
              <span>Hệ Thống Phân Tích & Tính Toán Vé Số Truyền Thống (XSKT)</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-100 flex items-center gap-3">
              <span>{region === "xsmn" ? "Xổ Số Miền Nam (XSMN)" : region === "xsmb" ? "Xổ Số Miền Bắc (XSMB)" : "Xổ Số Miền Trung (XSMT)"}</span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold">
                {is5D ? "Vé 5 Chữ Số (27 Giải)" : "Vé 6 Chữ Số (18 Giải)"}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1.5 max-w-2xl leading-relaxed">
              Ứng dụng thuật toán Cầu Pascal cộng dồn, ma trận Đầu - Đuôi Lô Tô, nhịp Gan tới hạn Mean Reversion và phân bổ Gauss vào săn vé Giải Đặc Biệt 2 Tỷ đồng.
            </p>
          </div>

          {/* Region Tabs & Live Sync */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSyncLive}
              disabled={isSyncing}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
              title="Đồng bộ kết quả mới nhất trực tiếp từ các đài XSKT"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-emerald-300" : ""}`} />
              <span>{isSyncing ? "Đang đồng bộ..." : "Cập Nhật Kỳ Mới Nhất"}</span>
            </button>

            <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <button
                onClick={() => setRegion("xsmn")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  region === "xsmn"
                    ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Miền Nam (6 Số)
              </button>
              <button
                onClick={() => setRegion("xsmb")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  region === "xsmb"
                    ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Miền Bắc (5 Số)
              </button>
              <button
                onClick={() => setRegion("xsmt")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  region === "xsmt"
                    ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Miền Trung (6 Số)
              </button>
            </div>
          </div>
        </div>

        {/* Latest Draw Highlight Strip */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400 font-semibold block">Kỳ Quay Mới Nhất</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Dữ liệu trực tiếp" />
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-bold text-slate-100">{latestDraw.province}</span>
              <span className="text-xs text-emerald-400 font-mono font-bold">({latestDraw.date})</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-1">Đã nạp {data.totalDraws} kỳ lịch sử</div>
          </div>

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-rose-500/10 border border-amber-500/30">
            <span className="text-[11px] text-amber-400 font-bold block uppercase tracking-wider">Giải Đặc Biệt ({is5D ? "5 Số" : "6 Số"})</span>
            <div className="text-2xl font-black font-mono tracking-widest text-amber-300 mt-0.5">
              {latestDraw.specialPrize}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold block">Đuôi Đặc Biệt (2 Số Cuối)</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-black font-mono text-emerald-400">
                {latestDraw.specialTwoDigits.toString().padStart(2, "0")}
              </span>
              <span className="text-xs text-slate-400">
                (Tổng {latestDraw.sumOfDigits} nút, {latestDraw.specialTwoDigits >= 50 ? "Tài" : "Xỉu"})
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold block">Bạch Thủ Pascal Hôm Nay</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-black font-mono text-indigo-400">
                {pascalBridge.bachThu}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                (Song thủ: {pascalBridge.songThu.join(" - ")})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Pillar Navigation Bar (Gộp gọn thành 3 khu vực trọng tâm) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800">
          <button
            onClick={() => setActiveTab("predictor")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === "predictor"
                ? "bg-amber-500 text-slate-950 shadow-sm font-black"
                : "text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-slate-800"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>1. Săn Vé Bậc Thang (2 Số → 3 Càng → Giải Đặc Biệt)</span>
          </button>

          <button
            onClick={() => {
              if (!["pascal", "head_tail", "gan", "trend_radar"].includes(activeTab)) {
                setActiveTab("pascal");
              }
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
              ["pascal", "head_tail", "gan", "trend_radar"].includes(activeTab)
                ? "bg-emerald-500 text-slate-950 shadow-sm font-black"
                : "text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-slate-800"
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>2. Phân Tích & Soi Cầu Hội Tụ (Pascal · Đầu Đuôi · Lô Gan)</span>
          </button>

          <button
            onClick={() => setActiveTab("checker")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === "checker" || activeTab === "history"
                ? "bg-sky-500 text-slate-950 shadow-sm font-black"
                : "text-slate-400 hover:text-slate-200 bg-slate-900/60 border border-slate-800"
            }`}
          >
            <Search className="h-4 w-4" />
            <span>3. Dò Vé Số & Bảng Kết Quả Mở Thưởng</span>
          </button>
        </div>

        {/* Sub-filter bar when Pillar 2 (Analysis) is active */}
        {["pascal", "head_tail", "gan", "trend_radar"].includes(activeTab) && (
          <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 w-fit overflow-x-auto">
            <button
              onClick={() => setActiveTab("pascal")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "pascal"
                  ? "bg-indigo-500 text-white font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Cầu Tam Giác Pascal
            </button>
            <button
              onClick={() => setActiveTab("head_tail")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "head_tail"
                  ? "bg-emerald-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Bảng Đầu - Đuôi & Câm
            </button>
            <button
              onClick={() => setActiveTab("gan")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "gan"
                  ? "bg-rose-500 text-white font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Lô Gan & Tần Suất Nóng
            </button>
            <button
              onClick={() => setActiveTab("trend_radar")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "trend_radar"
                  ? "bg-amber-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Radar Thể Trạng & Phân Vị
            </button>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* TAB 0: RADAR XU HƯỚNG & ĐA TẦNG THỜI GIAN (XSKT)               */}
      {/* ============================================================== */}
      {activeTab === "trend_radar" && data.archetypes && (
        <div className="space-y-6">
          {/* Active Regime Highlight Banner */}
          {(() => {
            const activeArch = data.archetypes.find(a => a.code === data.activeRegime) || data.archetypes[0];
            return (
              <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-amber-500/30 rounded-2xl p-6 relative overflow-hidden shadow-xl">
                <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
                        <Activity className="h-3.5 w-3.5 text-amber-400" />
                        Thể Trạng Hiện Tại (Kỳ #{data.latestDraw.id})
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        Cập nhật: {data.latestDraw.date} ({data.latestDraw.province})
                      </span>
                    </div>

                    <h3 className="text-2xl font-black text-slate-100 flex items-center gap-3">
                      <span>{activeArch.name}</span>
                      <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-mono">
                        {activeArch.code}
                      </span>
                    </h3>

                    <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                      {activeArch.description}
                    </p>

                    <div className="text-[11px] text-amber-400/90 font-medium">
                      📌 Tiêu chuẩn kích hoạt: <span className="font-semibold text-slate-200">{activeArch.criteria}</span>
                    </div>
                  </div>

                  {/* Active Stats Pill */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/70 p-4 rounded-xl border border-slate-800 shrink-0">
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Tần Suất</div>
                      <div className="text-lg font-black font-mono text-amber-300">{activeArch.percentage}%</div>
                      <div className="text-[10px] text-slate-400">({activeArch.count} / {data.totalDraws} kỳ)</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Run Length TB</div>
                      <div className="text-lg font-black font-mono text-emerald-400">~{activeArch.avgStreak} kỳ</div>
                      <div className="text-[10px] text-slate-400">Kỷ lục: {activeArch.maxStreak} kỳ</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Chu Kỳ Lặp</div>
                      <div className="text-lg font-black font-mono text-indigo-400">~{activeArch.avgRecurrenceGap} kỳ</div>
                      <div className="text-[10px] text-slate-400">Cách lần cuối: {activeArch.currentGap} kỳ</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Tổng Điểm G.ĐB</div>
                      <div className="text-lg font-black font-mono text-sky-400">{data.latestDraw.sumOfDigits} nút</div>
                      <div className="text-[10px] text-slate-400">{data.latestDraw.specialTwoDigits >= 50 ? "Tài (≥50)" : "Xỉu (<50)"}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 6 Thể Trạng Xu Hướng XSKT */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Compass className="h-5 w-5 text-amber-400" />
                  <span>Bảng Phân Loại 6 Thể Trạng Xu Hướng Của Vé Số Truyền Thống</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Đo lường định lượng trên toàn bộ {data.totalDraws} kỳ quay thực tế ({region === "xsmn" ? "Miền Nam" : region === "xsmb" ? "Miền Bắc" : "Miền Trung"})
                </p>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-950 text-slate-400 border border-slate-800 font-mono">
                Chuỗi Markov Đa Tầng
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.archetypes.map((arch) => {
                const isActive = arch.code === data.activeRegime;
                return (
                  <div
                    key={arch.code}
                    className={`rounded-xl p-4 border transition-all ${
                      isActive
                        ? "bg-slate-900 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30"
                        : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        arch.badgeColor === "emerald" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" :
                        arch.badgeColor === "sky" ? "bg-sky-500/20 text-sky-300 border border-sky-500/30" :
                        arch.badgeColor === "rose" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" :
                        arch.badgeColor === "amber" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" :
                        arch.badgeColor === "purple" ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" :
                        "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                      }`}>
                        {arch.shortName}
                      </span>
                      {isActive ? (
                        <span className="flex items-center gap-1 text-[10px] font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                          ĐANG KÍCH HOẠT
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          Cách đây {arch.currentGap} kỳ
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-100">{arch.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {arch.description}
                    </p>

                    <div className="mt-3.5 space-y-1.5 text-[11px] bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/60">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Tỷ lệ xuất hiện:</span>
                        <span className="font-mono font-bold text-slate-200">{arch.percentage}% ({arch.count} kỳ)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Độ kéo dài liên tục:</span>
                        <span className="font-mono font-bold text-emerald-400">~{arch.avgStreak} kỳ (Max: {arch.maxStreak} kỳ)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Chu kỳ lặp lại:</span>
                        <span className="font-mono font-bold text-indigo-400">~{arch.avgRecurrenceGap} kỳ</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Tổng nút trung bình:</span>
                        <span className="font-mono font-bold text-sky-400">~{arch.avgSum} điểm</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Khung Phân Vị Thực Nghiệm & Bật Nảy Hồi Quy Mean Reversion */}
          {data.empiricalPercentiles && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <Scale className="h-5 w-5 text-emerald-400" />
                    <span>Ngưỡng Phân Vị Cực Đoan & Định Luật Hồi Quy Về Trung Bình (Mean Reversion)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Xác định ngưỡng tới hạn P5 và P95 của tổng chữ số giải đặc biệt ({is5D ? "5 chữ số" : "6 chữ số"})
                  </p>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-bold">
                  Độ Tin Cậy Thực Nghiệm {">"} 95%
                </span>
              </div>

              {/* Percentiles Bar */}
              <div className="bg-slate-950/70 p-5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-300">Thang đo Phân vị Tổng nút Giải Đặc Biệt:</span>
                  <span className="text-amber-400 font-bold font-mono">
                    Kỳ này: {data.latestDraw.sumOfDigits} nút
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-2 text-center">
                  {[
                    { label: "P1 (Cực tiểu)", val: data.empiricalPercentiles.p1, color: "text-sky-400 bg-sky-950/40 border-sky-800/60" },
                    { label: "P5 (Đáy hồi quy)", val: data.empiricalPercentiles.p5, color: "text-emerald-400 bg-emerald-950/40 border-emerald-800/60" },
                    { label: "P10 (Biên dưới)", val: data.empiricalPercentiles.p10, color: "text-slate-300 bg-slate-900 border-slate-800" },
                    { label: "P50 (Trung vị Gauss)", val: data.empiricalPercentiles.p50, color: "text-amber-300 bg-amber-950/40 border-amber-800/60 font-bold" },
                    { label: "P90 (Biên trên)", val: data.empiricalPercentiles.p90, color: "text-slate-300 bg-slate-900 border-slate-800" },
                    { label: "P95 (Đỉnh hồi quy)", val: data.empiricalPercentiles.p95, color: "text-rose-400 bg-rose-950/40 border-rose-800/60" },
                    { label: "P99 (Cực đại)", val: data.empiricalPercentiles.p99, color: "text-purple-400 bg-purple-950/40 border-purple-800/60" },
                  ].map((p, idx) => {
                    const isCurrent = data.latestDraw.sumOfDigits === p.val;
                    return (
                      <div key={idx} className={`p-2.5 rounded-xl border ${p.color} ${isCurrent ? "ring-2 ring-amber-400" : ""}`}>
                        <div className="text-[10px] text-slate-400 font-medium truncate">{p.label}</div>
                        <div className="text-lg font-black font-mono mt-0.5">{p.val}</div>
                        <div className="text-[9px] text-slate-400">nút</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mean Reversion Amplitude Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 to-transparent border border-emerald-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowUpRight className="h-4 w-4" />
                      Pha Bật Nảy Hồi Quy Từ Đáy (Khi Tổng ≤ P5 = {data.empiricalPercentiles.p5})
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                      Xác suất: {data.empiricalPercentiles.lowExtremeBounceProb}%
                    </span>
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-300">
                    +{data.empiricalPercentiles.lowExtremeBounceDelta} điểm
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Khi tổng nút giải đặc biệt chìm sâu ≤ {data.empiricalPercentiles.p5} nút, <strong>{data.empiricalPercentiles.lowExtremeBounceProb}%</strong> kỳ tiếp theo sẽ bật ngược tăng trung bình <strong>+{data.empiricalPercentiles.lowExtremeBounceDelta} điểm</strong> về vùng lõi Gauss.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-gradient-to-r from-rose-500/10 to-transparent border border-rose-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowDownRight className="h-4 w-4" />
                      Pha Sụt Giảm Hồi Quy Từ Đỉnh (Khi Tổng ≥ P95 = {data.empiricalPercentiles.p95})
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300">
                      Xác suất: {data.empiricalPercentiles.highExtremePlungeProb}%
                    </span>
                  </div>
                  <div className="text-2xl font-black font-mono text-rose-300">
                    {data.empiricalPercentiles.highExtremePlungeDelta} điểm
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Khi tổng nút chạm ngưỡng đỉnh ≥ {data.empiricalPercentiles.p95} nút, <strong>{data.empiricalPercentiles.highExtremePlungeProb}%</strong> kỳ tiếp theo sẽ lao dốc giảm trung bình <strong>{data.empiricalPercentiles.highExtremePlungeDelta} điểm</strong> để tái lập cân bằng.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Hệ Thống 5 Dấu Hiệu Tiền Triệu Nhận Biết Sớm */}
          {data.earlyWarningIndicators && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-400" />
                    <span>Hệ Thống 5 Dấu Hiệu Tiền Triệu Nhận Biết Sớm Đảo Chiều Xu Hướng</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Quét tự động các chỉ báo tới hạn: Đầu câm/đuôi câm, nén lò xo lô gan, kiệt sức chuỗi bệt và ngưỡng phân vị
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 font-bold">
                    {data.earlyWarningIndicators.filter(i => i.isActive).length} / 5 Tín Hiệu Đang Kích Hoạt
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {data.earlyWarningIndicators.map((ind) => (
                  <div
                    key={ind.id}
                    className={`p-4 rounded-xl border transition-all ${
                      ind.isActive
                        ? "bg-slate-900 border-amber-500/50 shadow-md shadow-amber-500/5"
                        : "bg-slate-950/50 border-slate-800/80 opacity-75"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                          ind.isActive
                            ? "bg-amber-500 text-slate-950 animate-pulse"
                            : "bg-slate-800 text-slate-400"
                        }`}>
                          {ind.isActive ? "⚡ KÍCH HOẠT" : "BÌNH THƯỜNG"}
                        </span>
                        <h4 className="text-sm font-bold text-slate-100">{ind.name}</h4>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono">
                        <span className="text-slate-400">
                          Thành công: <strong className="text-emerald-400">{ind.historicalSuccessRate}%</strong>
                        </span>
                        <span className="text-slate-400">
                          Hệ số Lift: <strong className="text-amber-400">{ind.liftRatio}x</strong>
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {ind.description}
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                      <div className="text-slate-400">
                        Giá trị đo lường: <strong className="text-slate-200 font-mono">{ind.metricValue}</strong>
                      </div>
                      <div className="text-amber-300 font-semibold bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
                        🎯 Lời khuyên tác chiến: {ind.tacticalAdvice}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mô Hình Đa Tầng Thời Gian (Multi-Horizon Architecture 4 Tầng) */}
          {data.multiHorizon && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <Layers className="h-5 w-5 text-indigo-400" />
                    <span>Mô Hình Đa Tầng Thời Gian (Multi-Horizon Architecture - 4 Lớp Quan Sát)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Hệ thống không bao giờ dựa vào 1 kỳ liền trước mà kết hợp đồng thời 4 lớp quan sát từ 2 kỳ đến toàn bộ lịch sử
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Tầng 1: Động lượng vi mô */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    Tầng 1: Vi Mô (2 - 3 kỳ)
                  </span>
                  <div className="text-sm font-bold text-slate-100">Động Lượng Đầu/Đuôi & Lô Rơi</div>
                  <ul className="text-xs text-slate-400 space-y-1 mt-2">
                    <li>• Đầu áp đảo: <strong className="text-sky-300 font-mono">Đầu {data.multiHorizon.microMomentum.dominantHead}</strong></li>
                    <li>• Đuôi áp đảo: <strong className="text-sky-300 font-mono">Đuôi {data.multiHorizon.microMomentum.dominantTail}</strong></li>
                    <li>
                      • Đầu câm: <strong className="text-amber-400 font-mono">{data.multiHorizon.microMomentum.silentHeads.length > 0 ? `Đầu ${data.multiHorizon.microMomentum.silentHeads.join(", ")}` : "Không có"}</strong>
                    </li>
                    <li>
                      • Ứng viên lô rơi ±1: <strong className="text-emerald-400 font-mono">{data.multiHorizon.microMomentum.fallingLottoCandidates.map(n => n.toString().padStart(2, "0")).join(", ")}</strong>
                    </li>
                  </ul>
                </div>

                {/* Tầng 2: Nhịp ngắn hạn */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Tầng 2: Ngắn Hạn (5 - 10 kỳ)
                  </span>
                  <div className="text-sm font-bold text-slate-100">Cầu Nhịp & Chạm Nóng</div>
                  <ul className="text-xs text-slate-400 space-y-1 mt-2">
                    <li>• Tổng đề xuất hiện nhiều: <strong className="text-emerald-300 font-mono">Tổng {data.multiHorizon.shortTermHorizon.dominantSums.join(", ")}</strong></li>
                    <li>• Chạm mỏ neo: <strong className="text-emerald-300 font-mono">Chạm {data.multiHorizon.shortTermHorizon.hotTouches.join(", ")}</strong></li>
                    <li>• Nhịp chuỗi: <strong className="text-amber-300 font-mono">{data.multiHorizon.shortTermHorizon.streakType} ({data.multiHorizon.shortTermHorizon.streakLength} kỳ)</strong></li>
                  </ul>
                </div>

                {/* Tầng 3: Chu kỳ trung hạn */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Tầng 3: Trung Hạn (30 - 60 kỳ)
                  </span>
                  <div className="text-sm font-bold text-slate-100">Bản Đồ Nhiệt & Nén Lô Gan</div>
                  <ul className="text-xs text-slate-400 space-y-1 mt-2">
                    <li>• Số cặp gan đỏ chạm trần: <strong className="text-rose-400 font-mono">{data.multiHorizon.mediumTermHorizon.criticalGanPairs.length} cặp</strong></li>
                    <li>• Cặp tới hạn: <strong className="text-rose-300 font-mono">{data.multiHorizon.mediumTermHorizon.criticalGanPairs.slice(0, 3).map(n => n.toString().padStart(2, "0")).join(", ") || "An toàn"}</strong></li>
                    <li>• Chỉ số nén lò xo: <strong className="text-amber-400 font-mono">{data.multiHorizon.mediumTermHorizon.springCompressionIndex}/100</strong></li>
                  </ul>
                </div>

                {/* Tầng 4: Hồi quy Gauss toàn bộ */}
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Tầng 4: Lịch Sử ({data.totalDraws} kỳ)
                  </span>
                  <div className="text-sm font-bold text-slate-100">Lực Hồi Quy Gauss Chuẩn</div>
                  <ul className="text-xs text-slate-400 space-y-1 mt-2">
                    <li>• Tổng kỳ vọng μ: <strong className="text-purple-300 font-mono">{data.multiHorizon.macroGaussianHorizon.meanSum} nút</strong></li>
                    <li>• Độ lệch chuẩn σ: <strong className="text-purple-300 font-mono">±{data.multiHorizon.macroGaussianHorizon.stdDevSum}</strong></li>
                    <li>• Tỷ lệ trong lõi Gauss: <strong className="text-emerald-400 font-mono">{data.multiHorizon.macroGaussianHorizon.gaussianInCoreRate}%</strong></li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Ma Trận Chuyển Dịch Xác Suất Markov Đa Tầng */}
          {data.markovMatrix && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <Grid className="h-5 w-5 text-sky-400" />
                    <span>Ma Trận Xác Suất Chuyển Dịch Markov Giữa Các Thể Trạng XSKT</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Hàng ngang: Thể trạng kỳ hiện tại → Cột dọc: Xác suất chuyển dịch sang thể trạng ở kỳ tiếp theo (%)
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                      <th className="py-2.5 px-3">Từ Thể Trạng Hiện Tại \ Kỳ Kế</th>
                      <th className="py-2.5 px-3 text-center">Lõi Gauss</th>
                      <th className="py-2.5 px-3 text-center">Đáy Xỉu P10</th>
                      <th className="py-2.5 px-3 text-center">Đỉnh Tài P90</th>
                      <th className="py-2.5 px-3 text-center">Lô Rơi Đề</th>
                      <th className="py-2.5 px-3 text-center">Đề Kép</th>
                      <th className="py-2.5 px-3 text-center">Đầu Câm Nổ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {[
                      { code: "BALANCED_GAUSSIAN", name: "1. Trọng Tâm Gauss Cân Bằng" },
                      { code: "ASYMMETRIC_LOW_SKEW", name: "2. Lệch Biên Cực Tiểu (P10)" },
                      { code: "ASYMMETRIC_HIGH_SKEW", name: "3. Lệch Biên Cực Đại (P90)" },
                      { code: "STICKY_FALLING_DE", name: "4. Lô Rơi Mỏ Neo Từ Đề" },
                      { code: "TWIN_DRIFT", name: "5. Kép Bằng & Kép Lệch" },
                      { code: "SILENT_HEAD_TAIL_REBOUND", name: "6. Đầu Câm Đuôi Câm Bật Nổ" }
                    ].map((row) => {
                      const isCurrentRow = row.code === data.activeRegime;
                      const probs = (data.markovMatrix as Record<string, Record<string, number>>)[row.code] || {};
                      return (
                        <tr key={row.code} className={`hover:bg-slate-800/30 transition ${isCurrentRow ? "bg-amber-500/10 font-bold" : ""}`}>
                          <td className="py-3 px-3 text-slate-200 font-sans">
                            <div className="flex items-center gap-1.5">
                              {isCurrentRow && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />}
                              <span>{row.name}</span>
                              {isCurrentRow && <span className="text-[9px] px-1.5 py-0.2 bg-amber-500/20 text-amber-300 rounded font-bold">KỲ NÀY</span>}
                            </div>
                          </td>
                          {["BALANCED_GAUSSIAN", "ASYMMETRIC_LOW_SKEW", "ASYMMETRIC_HIGH_SKEW", "STICKY_FALLING_DE", "TWIN_DRIFT", "SILENT_HEAD_TAIL_REBOUND"].map((col) => {
                            const val = (probs as any)[col] ?? 0;
                            const isHigh = val >= 30;
                            return (
                              <td key={col} className={`py-3 px-3 text-center ${
                                isHigh ? "text-amber-300 font-black bg-amber-500/10" : "text-slate-400"
                              }`}>
                                {val}%
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* PILLAR 1: SĂN VÉ BẬC THANG 2D -> 3 CÀNG -> GIẢI ĐẶC BIỆT        */}
      {/* ============================================================== */}
      {activeTab === "predictor" && (
        <div className="space-y-6">
          {/* Stepped Multi-Tier Strategy Overview & 2D Tail Lock */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <div className="text-xs font-semibold text-amber-400 mb-0.5">
                  Chiến Thuật Phễu Bậc Thang Vé Số Truyền Thống ({is5D ? "5 Chữ Số" : "6 Chữ Số"})
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-100">
                  Khóa Đuôi 2 Số (Ăn Giải 8/7) → Ghép Cầu 3 Càng (Giải 6/5) → Đột Kích Giải Đặc Biệt
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chọn nhanh đuôi 2 số hội tụ bên dưới hoặc nhập 2 số yêu thích để khóa làm Mỏ Neo cho dàn vé.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-300">Số vé:</span>
                {[4, 6, 8, 10].map(num => (
                  <button
                    key={num}
                    onClick={() => setTicketCount(num)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold font-mono tabular-nums transition-all ${
                      ticketCount === num
                        ? "bg-amber-500 text-slate-950 font-black"
                        : "bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800"
                    }`}
                  >
                    {num}
                  </button>
                ))}

                <button
                  onClick={() => handleGenerateTickets()}
                  disabled={isGenerating}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ml-1"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Đang tạo dàn...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Tạo Dàn Vé Bậc Thang Mới</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick 2D Tail Anchor Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-medium mr-1">Khóa Đuôi 2 Số Mỏ Neo:</span>
              <button
                type="button"
                onClick={() => {
                  setLockedTail("");
                  handleGenerateTickets("");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  lockedTail === ""
                    ? "bg-emerald-500 text-slate-950 border-emerald-400 font-bold"
                    : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                Tự Động Phối Hợp
              </button>

              {[
                { label: `Bạch thủ Pascal (${pascalBridge.bachThu})`, val: pascalBridge.bachThu },
                { label: `Song thủ Pascal (${pascalBridge.songThu[1]})`, val: pascalBridge.songThu[1] },
                ...(topHotNumbers.slice(0, 2).map((h, idx) => ({
                  label: `Đuôi Nóng #${idx + 1} (${h.number.toString().padStart(2, "0")})`,
                  val: h.number.toString().padStart(2, "0")
                }))),
                ...(topGanNumbers.slice(0, 1).map(g => ({
                  label: `Gan Tới Hạn (${g.numberStr})`,
                  val: g.numberStr
                })))
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setLockedTail(item.val);
                    handleGenerateTickets(item.val);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums font-semibold border transition-colors ${
                    lockedTail === item.val
                      ? "bg-amber-500 text-slate-950 border-amber-400 font-bold"
                      : "bg-slate-950 text-slate-300 border-slate-800 hover:border-amber-500/40"
                  }`}
                >
                  {item.label}
                </button>
              ))}

              <div className="flex items-center gap-1.5 ml-auto">
                <input
                  type="text"
                  maxLength={2}
                  value={lockedTail}
                  onChange={e => setLockedTail(e.target.value.replace(/\D/g, ""))}
                  placeholder="Đuôi 00-99"
                  className="w-24 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                />
                {lockedTail.length === 2 && (
                  <button
                    type="button"
                    onClick={() => handleGenerateTickets(lockedTail)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300"
                  >
                    Áp dụng
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Ticket Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {customTickets.map((t, idx) => {
              const digits = t.ticketNumber.split("");
              return (
                <div
                  key={idx}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-colors"
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 mb-3 text-xs">
                      <span className="font-bold text-amber-400">
                        {t.steppedTier?.tierName || t.tacticalRole.name}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-slate-400 shrink-0">
                        Vé #{idx + 1}
                      </span>
                    </div>

                    {/* Big Ticket Display */}
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center my-2">
                      <span className="text-[10px] text-slate-400 font-semibold block mb-1.5">
                        Dãy Số Dự Thưởng Đài {t.province} ({is5D ? "5 Số" : "6 Số"})
                      </span>
                      <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                        {digits.map((d, dIdx) => {
                          const isTail2 = dIdx >= digits.length - 2;
                          const isHundred = dIdx === digits.length - 3;
                          return (
                            <span
                              key={dIdx}
                              className={`w-9 h-12 sm:w-10 sm:h-12 rounded-lg flex items-center justify-center text-lg sm:text-xl font-black font-mono tabular-nums ${
                                isTail2
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-400"
                                  : isHundred
                                  ? "bg-sky-500/15 text-sky-300 border border-sky-400/50"
                                  : "bg-slate-900 text-slate-100 border border-slate-800"
                              }`}
                            >
                              {d}
                            </span>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-center gap-2 text-xs text-slate-400 font-mono tabular-nums mt-3">
                        <span>Đuôi 2D: <strong className="text-amber-300">{t.twoDigitsTail}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span>3 Càng: <strong className="text-sky-300">{t.threeDigitsTail}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span>Tổng: <strong className="text-emerald-400">{t.sumOfDigits} nút</strong></span>
                      </div>
                    </div>

                    {/* Stepped Prize Ladder Breakdown */}
                    {t.steppedTier && (
                      <div className="my-3 p-3 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Bậc 1 (Giữ vốn):</span>
                          <span className="font-mono tabular-nums font-semibold text-emerald-400">{t.steppedTier.lowTierTarget}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Bậc 2 (Giải trung):</span>
                          <span className="font-mono tabular-nums font-semibold text-sky-300">{t.steppedTier.midTierTarget}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Bậc 3 (Độc đắc):</span>
                          <span className="font-mono tabular-nums font-semibold text-amber-300">{t.steppedTier.topTierTarget}</span>
                        </div>
                      </div>
                    )}

                    {/* Rationales */}
                    <div className="space-y-1 my-2 text-xs text-slate-400">
                      {t.rationales.slice(0, 3).map((r, rIdx) => (
                        <div key={rIdx} className="leading-relaxed">
                          <span className="text-amber-400 mr-1.5">•</span>
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-3 border-t border-slate-800 mt-2">
                    <button
                      onClick={() => copyToClipboard(t.ticketNumber, idx)}
                      className="flex-1 py-2 rounded-xl text-xs font-bold bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 transition flex items-center justify-center gap-1.5"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Đã Sao Chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-400" />
                          <span>Sao Chép Vé</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        setCheckTicketNumber(t.ticketNumber);
                        setActiveTab("checker");
                        handleCheckTicket(t.ticketNumber);
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition flex items-center gap-1"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Dò Vé</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: BẢNG MA TRẬN ĐẦU - ĐUÔI LÔ TÔ                             */}
      {/* ============================================================== */}
      {activeTab === "head_tail" && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Grid className="h-5 w-5 text-emerald-400" />
                  Bảng Thống Kê Đầu - Đuôi Lô Tô Kỳ #{latestDraw.id} ({latestDraw.province})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Phân tích tần suất xuất hiện và nhận diện các đầu/đuôi câm để bắt nhịp phản chấn
                </p>
              </div>
            </div>

            {/* Grid 0 to 9 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
              {/* Head Column */}
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-slate-950 font-bold text-xs text-amber-400 uppercase tracking-wider flex justify-between border border-slate-800">
                  <span>Đầu Số (0 - 9)</span>
                  <span>Cặp Số Xuất Hiện Trong Kỳ</span>
                </div>
                {headTailMatrix.map((item) => (
                  <div
                    key={item.digit}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                      item.isHeadSilent
                        ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                        : "bg-slate-950/60 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center font-black font-mono text-base text-amber-400">
                        {item.digit}
                      </span>
                      {item.isHeadSilent ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
                          Câm Đầu
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          ({item.headCount} lần nổ)
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 justify-end max-w-xs">
                      {item.headPairs.length > 0 ? (
                        item.headPairs.map((num, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-800 font-mono text-xs font-bold"
                          >
                            {num.toString().padStart(2, "0")}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 italic">Không có bóng nào</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tail Column */}
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-slate-950 font-bold text-xs text-emerald-400 uppercase tracking-wider flex justify-between border border-slate-800">
                  <span>Đuôi Số (0 - 9)</span>
                  <span>Cặp Số Xuất Hiện Trong Kỳ</span>
                </div>
                {headTailMatrix.map((item) => (
                  <div
                    key={item.digit}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                      item.isTailSilent
                        ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                        : "bg-slate-950/60 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center font-black font-mono text-base text-emerald-400">
                        {item.digit}
                      </span>
                      {item.isTailSilent ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
                          Câm Đuôi
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          ({item.tailCount} lần nổ)
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 justify-end max-w-xs">
                      {item.tailPairs.length > 0 ? (
                        item.tailPairs.map((num, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-slate-900 text-slate-200 border border-slate-800 font-mono text-xs font-bold"
                          >
                            {num.toString().padStart(2, "0")}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 italic">Không có bóng nào</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: SOI CẦU TAM GIÁC PASCAL                                   */}
      {/* ============================================================== */}
      {activeTab === "pascal" && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">
                  <Zap className="h-4 w-4" />
                  Thuật Toán Cầu Pascal Cộng Dồn Modulo 10
                </div>
                <h3 className="text-xl font-bold text-slate-100">
                  Cầu Bạch Thủ Pascal Từ G.ĐB [{pascalBridge.specialPrize}] + G1 [{pascalBridge.firstPrize}]
                </h3>
              </div>
              <div className="px-4 py-2 rounded-xl bg-indigo-500/20 border border-indigo-500/40 text-center">
                <span className="text-[10px] text-indigo-300 block font-semibold uppercase">Độ Tin Cậy Lịch Sử</span>
                <span className="text-xl font-black font-mono text-indigo-300">{pascalBridge.confidenceRate}%</span>
              </div>
            </div>

            {/* Inverted Triangle Steps Display */}
            <div className="my-6 p-6 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center space-y-2 overflow-x-auto">
              {pascalBridge.triangleSteps.map((step, sIdx) => {
                const isFinal = sIdx === pascalBridge.triangleSteps.length - 1;
                return (
                  <div
                    key={sIdx}
                    className={`flex items-center gap-1 tracking-widest font-mono text-xs sm:text-sm font-bold transition-all ${
                      isFinal
                        ? "text-xl sm:text-2xl text-amber-300 font-black p-2 rounded-lg bg-amber-500/20 border border-amber-500/40"
                        : sIdx === 0
                        ? "text-slate-300 bg-slate-900 px-3 py-1 rounded"
                        : "text-slate-400"
                    }`}
                  >
                    {step.split("").map((digit, dIdx) => (
                      <span key={dIdx} className="w-5 text-center">
                        {digit}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>

            {/* Result Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/30 text-center">
                <span className="text-xs text-indigo-300 font-bold block uppercase tracking-wider">Bạch Thủ Pascal</span>
                <span className="text-3xl font-black font-mono text-indigo-300 mt-1 block">
                  {pascalBridge.bachThu}
                </span>
                <p className="text-[11px] text-slate-400 mt-1">
                  Đầu {pascalBridge.bridgeDigits[0]} - Đuôi {pascalBridge.bridgeDigits[1]}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-center">
                <span className="text-xs text-amber-300 font-bold block uppercase tracking-wider">Cặp Song Thủ Bọc Lót</span>
                <span className="text-3xl font-black font-mono text-amber-300 mt-1 block">
                  {pascalBridge.songThu.join(" - ")}
                </span>
                <p className="text-[11px] text-slate-400 mt-1">
                  Đánh kèm cặp lộn để phòng ngừa bóng phản chiếu
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: THỐNG KÊ LÔ GAN & CHU KỲ                                 */}
      {/* ============================================================== */}
      {activeTab === "gan" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top 10 Lô Gan */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Snowflake className="h-5 w-5 text-sky-400" />
                  <h3 className="text-base font-bold text-slate-100">Top 10 Con Số Gan Lâu Chưa Về</h3>
                </div>
                <span className="text-xs text-slate-400">Trên {totalDraws} kỳ quay</span>
              </div>

              <div className="space-y-2.5">
                {topGanNumbers.map((g) => (
                  <div
                    key={g.number}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center font-black font-mono text-lg text-amber-300">
                        {g.numberStr}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-200">
                            {g.currentGan} kỳ chưa ra
                          </span>
                          {g.isOverdueLimit && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              Ngưỡng Tới Hạn
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Kỷ lục gan lịch sử: {g.maxGan} kỳ (Gần nhất: {g.lastAppearanceDate})
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-slate-400">
                        {g.heatScore}% Áp lực
                      </span>
                      <div className="w-16 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-rose-500 rounded-full"
                          style={{ width: `${Math.min(g.heatScore, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top 10 Số Nóng (Vận Tốc Nổ) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-rose-400" />
                  <h3 className="text-base font-bold text-slate-100">Top 10 Số Nóng Vận Tốc Cao (60 Kỳ)</h3>
                </div>
                <span className="text-xs text-rose-400 font-bold uppercase tracking-wider">Đang Vào Cầu</span>
              </div>

              <div className="space-y-2.5">
                {topHotNumbers.map((h, idx) => (
                  <div
                    key={h.number}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center font-black font-mono text-lg text-rose-300">
                        {h.number.toString().padStart(2, "0")}
                      </span>
                      <div>
                        <span className="text-sm font-bold text-slate-200">
                          Xuất hiện {h.count} lần
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          Tần suất: {h.percentage}% các giải
                        </span>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-900 text-slate-300 border border-slate-800">
                      Top #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PILLAR 3: DÒ VÉ SỐ TRÚNG THƯỞNG & BẢNG KẾT QUẢ MỞ THƯỞNG       */}
      {/* ============================================================== */}
      {(activeTab === "checker" || activeTab === "history") && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Search className="h-5 w-5 text-sky-400" />
                Dò Vé Số Truyền Thống Toàn Diện (Kiểm Tra 18 / 27 Giải)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Nhập dãy số trên vé của bạn ({is5D ? "5 chữ số" : "6 chữ số"}) để đối chiếu ngay với cơ cấu giải thưởng chính xác.
              </p>
            </div>

            {/* Input Form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-400 font-bold block mb-1.5 uppercase tracking-wider">
                  Nhập Số Vé ({is5D ? "5 Số" : "6 Số"}):
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={is5D ? 5 : 6}
                    value={checkTicketNumber}
                    onChange={(e) => setCheckTicketNumber(e.target.value.replace(/\D/g, ""))}
                    placeholder={is5D ? "Ví dụ: 84920" : "Ví dụ: 749216"}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xl font-mono font-black text-amber-300 tracking-widest focus:outline-none focus:border-amber-400"
                  />
                  {checkTicketNumber && (
                    <button
                      onClick={() => setCheckTicketNumber("")}
                      className="absolute right-3 top-3.5 text-xs text-slate-500 hover:text-slate-300"
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-bold block mb-1.5 uppercase tracking-wider">
                  Chọn Kỳ Quay Cần Dò:
                </label>
                <select
                  value={selectedDrawId}
                  onChange={(e) => setSelectedDrawId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-3.5 text-xs font-bold text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  {recentDraws.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.province} - {d.date} (#{d.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={() => handleCheckTicket()}
              disabled={isChecking}
              className="w-full py-3.5 rounded-xl text-sm font-bold bg-gradient-to-r from-sky-500 to-indigo-600 text-slate-950 hover:from-sky-400 hover:to-indigo-500 transition-all flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20"
            >
              {isChecking ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Đang đối soát giải thưởng...</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span>Tiến Hành Dò Vé Số Ngay</span>
                </>
              )}
            </button>

            {/* Checker Results */}
            {checkResult && (
              <div className="pt-6 border-t border-slate-800 space-y-4">
                {checkResult.totalWonVND > 0 ? (
                  <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-amber-950/40 border border-emerald-500/40 text-center space-y-2">
                    <span className="text-xs font-black text-emerald-400 uppercase tracking-widest block">
                      🎉 CHÚC MỪNG BẠN ĐÃ TRÚNG THƯỞNG!
                    </span>
                    <div className="text-3xl sm:text-4xl font-black text-amber-300 font-mono">
                      +{checkResult.totalWonVND.toLocaleString("vi-VN")} VNĐ
                    </div>
                    <p className="text-xs text-slate-300">
                      Vé <strong>[{checkResult.ticketNumber}]</strong> đối chiếu với kỳ quay {checkResult.province} ({checkResult.drawDate})
                    </p>
                  </div>
                ) : (
                  <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                    <p className="text-sm font-bold text-slate-300">
                      Vé [{checkResult.ticketNumber}] chưa trúng thưởng trong kỳ {checkResult.drawDate}.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Giải Đặc Biệt kỳ này là [{checkResult.specialPrize}]. Chúc bạn may mắn trong kỳ quay tiếp theo!
                    </p>
                  </div>
                )}

                {/* Match details table */}
                {checkResult.matches.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Chi Tiết Các Giải Trúng:
                    </span>
                    <div className="space-y-2">
                      {checkResult.matches.map((m, mIdx) => (
                        <div
                          key={mIdx}
                          className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between gap-4"
                        >
                          <div>
                            <span className="text-sm font-bold text-emerald-300 block">{m.prizeName}</span>
                            <span className="text-xs text-slate-400">{m.ruleExplanation}</span>
                          </div>
                          <span className="text-sm font-black font-mono text-amber-300">
                            {m.prizeValueVND.toLocaleString("vi-VN")} đ
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-purple-400" />
                  Bảng Kết Quả Chi Tiết 18/27 Giải Lịch Sử ({recentDraws.length} Kỳ Gần Nhất)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Lưu trữ kết quả truyền thống đầy đủ để đối chiếu và kiểm tra
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {recentDraws.map((d) => (
                <div
                  key={d.id}
                  className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-slate-100">{d.province}</span>
                      <span className="text-xs text-slate-400 font-mono">#{d.id}</span>
                    </div>
                    <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/20">
                      Ngày mở thưởng: {d.date}
                    </span>
                  </div>

                  {/* Prizes breakdown table */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                      <span className="text-[10px] text-amber-400 font-bold block uppercase">Giải Đặc Biệt</span>
                      <span className="text-xl font-black font-mono text-amber-300 tracking-wider">
                        {d.specialPrize}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase">Giải Nhất</span>
                      <span className="text-base font-bold font-mono text-slate-200">
                        {d.firstPrize}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase">Giải Nhì</span>
                      <span className="text-xs font-mono text-slate-300">
                        {d.prizes.g2.join(" - ")}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase">Giải Ba</span>
                      <span className="text-xs font-mono text-slate-300">
                        {d.prizes.g3.slice(0, 3).join(" - ")}
                      </span>
                    </div>
                  </div>

                  {/* 2-Digit Pool Strip */}
                  <div className="pt-2 flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-slate-500 font-bold text-[11px]">Đầu Đuôi Lô Tô:</span>
                    {d.twoDigitPrizes.slice(0, 18).map((num, nIdx) => (
                      <span
                        key={nIdx}
                        className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-mono text-[11px]"
                      >
                        {num.toString().padStart(2, "0")}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
