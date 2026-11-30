import React, { useState, useEffect } from "react";
import {
  Target,
  User,
  Users,
  Flame,
  ShieldCheck,
  Zap,
  Crosshair,
  ChevronRight,
  Activity,
  Percent,
  ArrowRight,
  Compass,
  Sparkles,
  Scale,
  Shield,
  Layers,
  CheckCircle2,
  Lock,
  Unlock,
  RotateCcw,
  Award
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  ProductType,
  TicketPrediction,
  UpcomingRegimeForecast,
  BarbellPortfolioMetrics,
  ConvergenceAnchorNode
} from "../types";

interface RecentDrawItem {
  id: string;
  date: string;
  period?: string;
  result: number[];
}

interface BaoResponse {
  baoNumbers: number[];
  specialNumber?: number | number[];
  breakdown: string[] | any;
  backtestResult: any;
  targetDrawInfo?: {
    predictedDrawId: string;
    basedOnLatestDrawId: string;
    basedOnLatestDrawDate: string;
    basedOnLatestDrawResult: number[];
    isHistoricalWalkForward: boolean;
  };
  actualDrawComparison?: {
    drawId: string;
    drawDate: string;
    actualMain: number[];
    actualSpecial?: number;
    matchedMain: number[];
    matchedMainCount: number;
    matchedSpecial: boolean;
    prizeSummary: string;
  } | null;
  lastDrawWalkForwardVerification?: {
    verifiedDrawId: string;
    verifiedDrawDate: string;
    basedOnDrawId: string;
    predictedBaoNumbers: number[];
    predictedSpecial?: number | number[];
    actualMain: number[];
    actualSpecial?: number;
    matchedMain: number[];
    matchedMainCount: number;
    matchedSpecial: boolean;
  } | null;
  recentDraws?: RecentDrawItem[];
}

interface JackpotHunterViewProps {
  product: ProductType;
  initialRegime?: string;
  externalLockedAnchors?: number[];
  onClearExternalAnchors?: () => void;
  onNavigateBacktest: (numbers: number[], special?: number | number[]) => void;
  onNavigateBao?: () => void;
  onNavigateEvaluator?: (nums: number[], spec?: number | number[]) => void;
  onToast: (msg: string) => void;
}

export const JackpotHunterView: React.FC<JackpotHunterViewProps> = ({
  product,
  initialRegime,
  externalLockedAnchors,
  onClearExternalAnchors,
  onNavigateBacktest,
  onToast
}) => {
  const [playMode, setPlayMode] = useState<"solo" | "syndicate">("solo");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Target Draw Selector ("next" = upcoming draw, or specific drawId e.g. "01003" for walk-forward verification)
  const [targetDrawId, setTargetDrawId] = useState<string>("next");
  const [recentDraws, setRecentDraws] = useState<RecentDrawItem[]>([]);
  const [soloTargetDrawInfo, setSoloTargetDrawInfo] = useState<any>(null);

  // Solo / Stepped Multi-Tier State
  const [soloCount, setSoloCount] = useState(6);
  const [soloTickets, setSoloTickets] = useState<TicketPrediction[]>([]);
  const [targetRegime, setTargetRegime] = useState<string>(initialRegime || "auto_forecast");
  const [forecastInfo, setForecastInfo] = useState<UpcomingRegimeForecast | null>(null);
  const [portfolioMode, setPortfolioMode] = useState<"low_tier_max_hit" | "high_tier_concentrated" | "barbell" | "pure_gaussian">("low_tier_max_hit");
  const [portfolioMetrics, setPortfolioMetrics] = useState<BarbellPortfolioMetrics | null>(null);

  // Multi-Factor Convergence Anchors & Interactive Lock State
  const [convergenceAnchors, setConvergenceAnchors] = useState<ConvergenceAnchorNode[]>([]);
  const [lockedAnchors, setLockedAnchors] = useState<number[]>([]);
  const [lockedSpecial, setLockedSpecial] = useState<number | undefined>(undefined);
  const [topSpecialCandidates, setTopSpecialCandidates] = useState<number[]>([]);

  // Syndicate State (Default Bao 6 for Lotto 5/35, Bao 7 for 6/55 & 6/45)
  const [baoType, setBaoType] = useState<string>(product === "lotto535" ? "bao6" : "bao7");
  const [specialBaoType, setSpecialBaoType] = useState<string>("auto");
  const [baoResult, setBaoResult] = useState<BaoResponse | null>(null);

  const is535 = product === "lotto535";
  const maxNum = product === "power645" ? 45 : product === "power655" ? 55 : 35;
  const productName = product === "power655" ? "Power 6/55" : product === "power645" ? "Mega 6/45" : "Lotto 5/35";

  // Sync external locked anchors from Pillar 2 (DataInsightsView)
  useEffect(() => {
    if (externalLockedAnchors && externalLockedAnchors.length > 0) {
      const valid = externalLockedAnchors.filter(n => n >= 1 && n <= maxNum).slice(0, 3);
      setLockedAnchors(valid);
      fetchSoloTickets(valid, lockedSpecial, true, targetDrawId);
    }
  }, [externalLockedAnchors]);

  useEffect(() => {
    if (initialRegime) {
      setTargetRegime(initialRegime);
    }
  }, [initialRegime]);

  // Reset and auto-load Convergence Anchors + initial Stepped Portfolio when product changes
  useEffect(() => {
    setLockedAnchors([]);
    setLockedSpecial(undefined);
    setBaoResult(null);
    setTargetDrawId("next");
    const defaultBaoForProd = product === "lotto535" ? "bao6" : "bao7";
    setBaoType(defaultBaoForProd);

    Promise.all([
      fetch(`/api/convergence-anchors/${product}`).then(r => (r.ok ? r.json() : null)),
      fetch(`/api/archetype-regime-analysis/${product}`).then(r => (r.ok ? r.json() : null))
    ])
      .then(([convData, regimeData]) => {
        if (convData?.topConvergenceAnchors) {
          setConvergenceAnchors(convData.topConvergenceAnchors);
        }
        if (convData?.topSpecialList) {
          setTopSpecialCandidates(convData.topSpecialList);
        }
        if (regimeData?.forecast) {
          setForecastInfo(regimeData.forecast);
        }
        fetchSoloTickets([], undefined, true, "next");
        fetchBaoTickets(defaultBaoForProd, "next", [], undefined, true);
      })
      .catch(() => {
        fetchSoloTickets([], undefined, true, "next");
      });
  }, [product]);

  const toggleAnchorBall = (num: number) => {
    setLockedAnchors(prev => {
      if (prev.includes(num)) {
        return prev.filter(n => n !== num);
      }
      if (prev.length >= 3) {
        onToast("Chỉ nên khóa tối đa 3 số Mỏ Neo để dàn vé giữ độ phủ linh hoạt.");
        return [...prev.slice(1), num];
      }
      return [...prev, num];
    });
  };

  const fetchSoloTickets = async (
    overrideAnchors?: number[],
    overrideSpecial?: number,
    silentToast = false,
    overrideTargetDrawId?: string
  ) => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const anchorsToUse = overrideAnchors !== undefined ? overrideAnchors : lockedAnchors;
      const specialToUse = overrideSpecial !== undefined ? overrideSpecial : lockedSpecial;
      const drawIdToUse = overrideTargetDrawId !== undefined ? overrideTargetDrawId : targetDrawId;

      const res = await fetch(`/api/predict/${product}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          strategy:
            portfolioMode === "low_tier_max_hit"
              ? "low_tier_max_hit"
              : portfolioMode === "high_tier_concentrated"
              ? "high_tier_concentrated"
              : portfolioMode === "barbell"
              ? "barbell_portfolio"
              : "ai_adaptive",
          count: soloCount,
          targetRegime,
          portfolioMode,
          lockedAnchors: anchorsToUse,
          lockedSpecial: is535 ? specialToUse : undefined,
          targetDrawId: drawIdToUse
        })
      });
      if (!res.ok) throw new Error("Không thể tạo dàn vé Bậc Thang");
      const data = await res.json();
      setSoloTickets(data.tickets || []);
      setPortfolioMetrics(data.portfolioMetrics || null);
      if (data.targetDrawInfo) {
        setSoloTargetDrawInfo(data.targetDrawInfo);
      }
      if (Array.isArray(data.recentDraws) && data.recentDraws.length > 0) {
        setRecentDraws(data.recentDraws);
      }
      if (data.portfolioMetrics?.topConvergenceAnchors) {
        setConvergenceAnchors(data.portfolioMetrics.topConvergenceAnchors);
      }
      if (data.regimeForecast) {
        setForecastInfo(data.regimeForecast);
      }
      if (!silentToast) {
        onToast(
          `Đã thiết lập dàn ${data.tickets?.length || soloCount} vé Mô Hình 5 Cầu Thực Chiến (Kỳ #${data.targetDrawInfo?.predictedDrawId || ""})!`
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchBaoTickets = async (
    overrideBaoType?: string,
    overrideTargetDrawId?: string,
    overrideAnchors?: number[],
    overrideSpecial?: number,
    silentToast = false
  ) => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const activeBaoType = overrideBaoType || baoType;
      const activeDrawId = overrideTargetDrawId !== undefined ? overrideTargetDrawId : targetDrawId;
      const activeAnchorsList = overrideAnchors !== undefined ? overrideAnchors : lockedAnchors;
      const activeSpec = overrideSpecial !== undefined ? overrideSpecial : lockedSpecial;

      const effectiveSpecialBao =
        is535 && activeBaoType === "bao5_spec" && (!specialBaoType || specialBaoType === "auto")
          ? "3"
          : is535
          ? specialBaoType
          : undefined;
      const res = await fetch(`/api/bao-generate-optimized/${product}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baoType: activeBaoType,
          specialBaoType: effectiveSpecialBao,
          lockedAnchors: activeAnchorsList,
          specialNumber: activeSpec,
          targetDrawId: activeDrawId
        })
      });
      if (!res.ok) throw new Error("Lỗi khi tính toán Lưới Bao Dự Báo Kỳ Tới");
      const data: BaoResponse = await res.json();
      setBaoResult(data);
      if (Array.isArray(data.recentDraws) && data.recentDraws.length > 0) {
        setRecentDraws(data.recentDraws);
      }
      if (!silentToast) {
        onToast(
          `Đã thiết lập gói ${activeBaoType.toUpperCase()} Kỳ #${data.targetDrawInfo?.predictedDrawId || ""} (${data.baoNumbers.length} số chính${
            is535 && data.specialNumber !== undefined
              ? ` + ${Array.isArray(data.specialNumber) ? data.specialNumber.length : 1} số ĐB`
              : ""
          })!`
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTargetDrawChange = (newDrawId: string) => {
    setTargetDrawId(newDrawId);
    if (playMode === "solo") {
      fetchSoloTickets(lockedAnchors, lockedSpecial, false, newDrawId);
    } else {
      fetchBaoTickets(baoType, newDrawId, lockedAnchors, lockedSpecial, false);
    }
  };

  const handleGenerate = () => {
    if (playMode === "solo") fetchSoloTickets();
    else fetchBaoTickets();
  };

  const activeAnchorSet = new Set(
    lockedAnchors.length > 0 ? lockedAnchors : portfolioMetrics?.activeAnchors || []
  );

  return (
    <div className="space-y-6">
      {/* Header & Stepped Multi-Tier Funnel Concept */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="text-xs font-semibold text-amber-400 tracking-wide mb-1">
              Chiến Thuật Dự Báo Bậc Thang Đa Tầng · {productName}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
              Hệ Thống Dự Báo Kỳ Tới & Săn Giải Bậc Thang (Giải Phụ → Giải Đặc Biệt)
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-3xl leading-relaxed">
              Thuật toán tính <strong>Xác Suất Chuyển Tiếp Có Điều Kiện P(n | Kỳ Vừa Quay)</strong> từ kỳ quay mới nhất kết hợp với <strong>Điểm Rơi Chu Kỳ (Số Kỳ Nghỉ ≈ Chu Kỳ Trung Bình)</strong> để chọn đúng số lượng quả bóng chuẩn quy định Vietlott — nuôi vốn ở Giải Phụ và mở cầu nối thẳng tới <strong>Giải Đặc Biệt / Jackpot</strong>.
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setPlayMode("solo")}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                playMode === "solo"
                  ? "bg-emerald-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <User className="h-4 w-4" />
              Dàn Vé Đơn Bậc Thang ({is535 ? "5 số + 1 ĐB" : "6 số chuẩn"})
            </button>
            <button
              onClick={() => {
                setPlayMode("syndicate");
                if (!baoResult) fetchBaoTickets();
              }}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                playMode === "syndicate"
                  ? "bg-amber-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Users className="h-4 w-4" />
              Vé Bao Dự Báo Kỳ Tới (Ăn Cụm Giải)
            </button>
          </div>
        </div>

        {/* 3-Step Visual Funnel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          <div className="bg-slate-950 border border-slate-800/90 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-400 mb-1.5">
              <span>Bậc 1 · Nền Móng Giữ Vốn</span>
              <span className="font-mono text-[11px] text-slate-400">Hạt nhân chuyển tiếp</span>
            </div>
            <div className="text-sm font-bold text-slate-100 mb-1">
              {is535 ? "Săn Giải KK, Giải Năm & Giải Tư" : "Săn Giải Ba (3 số) & Giải Nhì (4 số)"}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Khóa các bóng có xác suất nổ tiếp cao nhất sau kỳ vừa quay P(n | Kỳ trước) và sát biên ±1 để ăn chắc giải nền.
            </p>
          </div>

          <div className="bg-slate-950 border border-slate-800/90 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-sky-400 mb-1.5">
              <span>Bậc 2 · Cầu Nối Giải Nhất/Nhì</span>
              <span className="font-mono text-[11px] text-slate-400">Cộng hưởng đồng xuất</span>
            </div>
            <div className="text-sm font-bold text-slate-100 mb-1">
              {is535 ? "Săn Giải Ba, Giải Nhì & Giải Nhất" : "Săn Giải Nhì (4 số) & Giải Nhất (5 số)"}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ghép Hạt Nhân Bậc 1 với các bóng đồng xuất hiện có điều kiện mạnh nhất để kéo 2–3 số trúng lên 4–5 số.
            </p>
          </div>

          <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs font-bold text-amber-400 mb-1.5">
              <span>Bậc 3 · Đón Điểm Rơi Độc Đắc</span>
              <span className="font-mono text-[11px] text-slate-400">Đúng nhịp chu kỳ</span>
            </div>
            <div className="text-sm font-bold text-amber-300 mb-1">
              {is535 ? "Mục Tiêu Giải Đặc Biệt (5/5 + ĐB)" : "Mục Tiêu Jackpot 2 & Jackpot 1"}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Bổ sung các bóng đang chạm đúng chu kỳ nghỉ trung bình (Nghỉ ≈ Chu kỳ chuẩn) để khóa trọn bộ Giải Đặc Biệt.
            </p>
          </div>
        </div>
      </div>

      {/* INTERACTIVE CONVERGENCE ANCHOR SELECTOR (BỘ CHỌN HẠT NHÂN MỎ NEO KỲ TỚI) */}
      {convergenceAnchors.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-emerald-400 mb-0.5">
                Bước 1 · Chọn Hoặc Để Máy Tự Khóa Hạt Nhân Dự Báo Kỳ Tới (Áp dụng cho cả Vé Đơn & Vé Bao)
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-100">
                Top 10 Quả Bóng Có Xác Suất Chuyển Tiếp & Điểm Rơi Chu Kỳ Cao Nhất Kỳ Tới
              </h3>
            </div>

            <div className="flex items-center gap-2">
              {lockedAnchors.length > 0 ? (
                <button
                  onClick={() => {
                    setLockedAnchors([]);
                    setLockedSpecial(undefined);
                    if (onClearExternalAnchors) onClearExternalAnchors();
                    if (playMode === "solo") fetchSoloTickets([], undefined);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại Mỏ Neo Tự Động
                </button>
              ) : (
                <span className="text-xs text-slate-400 font-mono">
                  Mỏ Neo Tự Động:{" "}
                  <strong className="text-amber-300">
                    {(portfolioMetrics?.activeAnchors || []).map(n => n.toString().padStart(2, "0")).join(" · ")}
                  </strong>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {convergenceAnchors.slice(0, 10).map((node, i) => {
              const isLockedByUser = lockedAnchors.includes(node.number);
              const isAutoActive = lockedAnchors.length === 0 && (portfolioMetrics?.activeAnchors || []).includes(node.number);
              const isHighlighted = isLockedByUser || isAutoActive;

              return (
                <button
                  key={node.number}
                  type="button"
                  onClick={() => toggleAnchorBall(node.number)}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    isHighlighted
                      ? "bg-amber-500/10 border-amber-500/50 text-slate-100"
                      : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-8 h-8 rounded-full font-mono tabular-nums font-bold text-sm flex items-center justify-center border ${
                          isHighlighted
                            ? "bg-amber-500 text-slate-950 border-amber-400"
                            : "bg-slate-900 text-slate-200 border-slate-700"
                        }`}
                      >
                        {node.number.toString().padStart(2, "0")}
                      </span>
                      <div>
                        <span className="text-[11px] text-slate-400 block">Hạng #{i + 1}</span>
                        <span className="text-xs font-mono tabular-nums font-bold text-emerald-400">
                          {node.transitionProbPercent ? `XS ${node.transitionProbPercent}%` : `${node.convergenceScore}đ`}
                        </span>
                      </div>
                    </div>
                    {isLockedByUser ? (
                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                    ) : isAutoActive ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-slate-600" />
                    )}
                  </div>

                  <div className="text-[11px] text-slate-300 font-medium line-clamp-1 mb-1">
                    {node.reasonTag}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                    Nghỉ: {node.drawsAgo}/{node.avgCycleGap || 6} kỳ · 15 kỳ: {node.freq15} lần
                  </div>
                </button>
              );
            })}
          </div>

          {/* Special Ball Anchor Selector for Lotto 5/35 */}
          {is535 && (
            <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-300">
                <strong className="text-rose-300">Khóa Số Đặc Biệt Lotto 5/35 (1–12):</strong>{" "}
                <span className="text-slate-400">
                  Trúng Số Đặc Biệt giúp ăn ngay Giải Khuyến Khích / Giải Năm và là chìa khóa mở Giải Đặc Biệt.
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setLockedSpecial(undefined)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                    lockedSpecial === undefined
                      ? "bg-rose-500 text-slate-950 border-rose-400 font-bold"
                      : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                  }`}
                >
                  Tự động ({portfolioMetrics?.anchorSpecial?.toString().padStart(2, "0") || topSpecialCandidates[0]?.toString().padStart(2, "0") || "07"})
                </button>
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map(sp => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setLockedSpecial(sp === lockedSpecial ? undefined : sp)}
                    className={`w-7 h-7 rounded-lg text-xs font-mono tabular-nums font-bold border transition-colors ${
                      lockedSpecial === sp
                        ? "bg-rose-500 text-slate-950 border-rose-400"
                        : topSpecialCandidates.includes(sp)
                        ? "bg-rose-500/10 text-rose-300 border-rose-500/30 hover:border-rose-400"
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {sp.toString().padStart(2, "0")}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* UPCOMING DRAW FORECAST CONTEXT BAR */}
      {recentDraws[0] && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Compass className="h-4 w-4 shrink-0" />
              <span>
                Mục Tiêu Dự Báo Trực Tiếp Kỳ Tiếp Theo (#{(parseInt(recentDraws[0].id, 10) + 1).toString().padStart(5, "0")}) · Phân Tầng 3 Miền (01–10 · 11–22 · 23–35)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Tính toán trực tiếp từ kỳ mở thưởng mới nhất{" "}
              <strong className="text-slate-200 font-mono">
                #{recentDraws[0].id} ({recentDraws[0].date}{recentDraws[0].period ? ` · ${recentDraws[0].period}` : ""})
              </strong>{" "}
              — Kết quả vừa ra:{" "}
              <strong className="text-amber-300 font-mono">
                {recentDraws[0].result
                  .slice(0, is535 ? 5 : 6)
                  .map(n => n.toString().padStart(2, "0"))
                  .join(" - ")}
                {is535 && recentDraws[0].result[5] !== undefined
                  ? ` + ĐB ${recentDraws[0].result[5].toString().padStart(2, "0")}`
                  : ""}
              </strong>
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 shrink-0">
            Cân bằng chuẩn Thấp/Cao & Chẵn/Lẻ · Chống tụ cụm lệch biên
          </div>
        </div>
      )}

      {/* GENERATION CONTROLS BAR */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row gap-5 items-stretch lg:items-center justify-between">
        {playMode === "solo" ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Quy mô Dàn Vé Bậc Thang: <span className="font-mono tabular-nums text-emerald-400">{soloCount} vé</span>
              </label>
              <input
                type="range"
                min="3"
                max="15"
                step="1"
                value={soloCount}
                onChange={e => setSoloCount(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <span className="text-[11px] text-slate-400 block mt-1">
                Mỗi vé chuẩn {is535 ? "5 số chính + 1 số ĐB" : "6 số chính"} (Không dư số)
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Kịch Bản Thể Trạng Kỳ Tới:
              </label>
              <select
                value={targetRegime}
                onChange={e => setTargetRegime(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl p-2.5 outline-none w-full font-medium focus:border-emerald-500"
              >
                <option value="auto_forecast">
                  Tự động theo Markov ({forecastInfo?.dominantForecast?.name || "Hài Hòa Gauss"} · {forecastInfo?.dominantForecast?.probability || 47}%)
                </option>
                <option value="BALANCED_GAUSSIAN">Hài Hòa Chuẩn Gauss (Cân bằng Thấp/Cao)</option>
                <option value="EXTREME_HIGH">Phản Chấn Đuôi Cao (High-Skew Rebound)</option>
                <option value="WIDE_DISPERSAL">Phân Mảnh Giãn Rộng (Wide Dispersal)</option>
                <option value="CONSECUTIVE_CLUSTER">Bó Hẹp Cụm Liền Kề (Cluster Chain)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Chế Độ Phân Bổ:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPortfolioMode("low_tier_max_hit")}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    portfolioMode === "low_tier_max_hit"
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  Phủ Giải Thấp
                </button>
                <button
                  type="button"
                  onClick={() => setPortfolioMode("high_tier_concentrated")}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    portfolioMode === "high_tier_concentrated"
                      ? "bg-purple-500/20 text-purple-300 border-purple-500/50"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  Nén Cụm Săn Cao
                </button>
                <button
                  type="button"
                  onClick={() => setPortfolioMode("barbell")}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    portfolioMode === "barbell"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  Đa Tầng Bậc Thang
                </button>
                <button
                  type="button"
                  onClick={() => setPortfolioMode("pure_gaussian")}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    portfolioMode === "pure_gaussian"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  Thuần Tâm Gauss
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Loại Vé Bao Chuẩn Quy Định Vietlott (Đúng Số Lượng Bóng)
              </label>
              <select
                value={baoType}
                onChange={e => {
                  const nextBao = e.target.value;
                  setBaoType(nextBao);
                  fetchBaoTickets(nextBao, targetDrawId, lockedAnchors, lockedSpecial, true);
                }}
                className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl p-2.5 w-full outline-none"
              >
                {is535 ? (
                  <>
                    <option value="bao4">Bao 4 số chính (4 số đinh + Đảo 31 số còn lại = 31 vé)</option>
                    <option value="bao5_spec">5 Số Chính Chuẩn + Bao Bóng Đặc Biệt (Săn Độc Đắc)</option>
                    <option value="bao6">Bao 6 số chính (Đúng 6 số chính = 6 vé đơn)</option>
                    <option value="bao7">Bao 7 số chính (Đúng 7 số chính = 21 vé đơn)</option>
                    <option value="bao8">Bao 8 số chính (Đúng 8 số chính = 56 vé đơn)</option>
                    <option value="bao9">Bao 9 số chính (Đúng 9 số chính = 126 vé đơn)</option>
                    <option value="bao10">Bao 10 số chính (Đúng 10 số chính = 252 vé đơn)</option>
                  </>
                ) : (
                  <>
                    <option value="bao5">
                      Bao 5 số đinh (5 số chuẩn + Đảo {product === "power655" ? "50" : "40"} số còn lại)
                    </option>
                    <option value="bao7">Bao 7 (Đúng 7 số chính = 7 vé đơn)</option>
                    <option value="bao8">Bao 8 (Đúng 8 số chính = 28 vé đơn)</option>
                    <option value="bao9">Bao 9 (Đúng 9 số chính = 84 vé đơn)</option>
                    <option value="bao10">Bao 10 (Đúng 10 số chính = 210 vé đơn)</option>
                    <option value="bao12">Bao 12 (Đúng 12 số chính = 924 vé đơn)</option>
                  </>
                )}
              </select>
            </div>
            {is535 && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Số Lượng Bóng Đặc Biệt Đi Kèm (Từ 01–12)
                </label>
                <select
                  value={specialBaoType || "auto"}
                  onChange={e => setSpecialBaoType(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl p-2.5 w-full outline-none"
                >
                  <option value="auto">Đúng 1 Bóng Đặc Biệt Dự Báo Cao Nhất (Chuẩn 1 ĐB)</option>
                  <option value="2">Bao 2 Bóng Đặc Biệt (Nhân đôi cơ hội Độc Đắc)</option>
                  <option value="3">Bao 3 Bóng Đặc Biệt</option>
                  <option value="4">Bao 4 Bóng Đặc Biệt</option>
                  <option value="6">Bao 6 Bóng Đặc Biệt (Phủ 50% lồng cầu ĐB)</option>
                </select>
              </div>
            )}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className={`px-6 py-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap ${
            isGenerating
              ? "bg-slate-800 text-slate-500 cursor-not-allowed"
              : playMode === "solo"
              ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
              : "bg-amber-500 hover:bg-amber-400 text-slate-950"
          }`}
        >
          {isGenerating ? (
            <>
              <Activity className="h-4 w-4 animate-spin" />
              Đang tính toán 5 Cầu...
            </>
          ) : (
            <>
              <Crosshair className="h-4 w-4" />
              {playMode === "solo"
                ? targetDrawId === "next"
                  ? "Dự Báo Dàn Vé Đơn Kỳ Tới"
                  : `Kiểm Chứng Dàn Vé Kỳ #${targetDrawId}`
                : targetDrawId === "next"
                ? "Dự Báo Bộ Số Vé Bao Kỳ Tới"
                : `Kiểm Chứng Vé Bao Kỳ #${targetDrawId}`}
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* RESULTS AREA */}
      <AnimatePresence mode="wait">
        {playMode === "solo" && soloTickets.length > 0 && (
          <motion.div
            key="solo-results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* REAL 100-DRAW PORTFOLIO VERIFICATION & METRICS */}
            {portfolioMetrics && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-semibold text-emerald-400">
                      Kiểm Chứng Thực Chiến Dàn Vé Trên 100 Kỳ Quay Gần Nhất
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-100 mt-0.5">
                      Hiệu Suất Phễu Bậc Thang & Độ Phủ Hạt Nhân Mỏ Neo
                    </h3>
                  </div>

                  {portfolioMetrics.distinctNumbersList.length > 0 && (
                    <button
                      onClick={() =>
                        onNavigateBacktest(
                          portfolioMetrics.distinctNumbersList.slice(0, 12),
                          portfolioMetrics.anchorSpecial
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-emerald-300 border border-slate-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <span>Đưa Toàn Dàn Sang Kiểm Định Backtest</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* 4 Quantitative KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">Mỏ Neo Khóa Xuyên Suốt</div>
                    <div className="text-lg font-black text-amber-300 font-mono tabular-nums">
                      {(portfolioMetrics.activeAnchors || []).map(n => n.toString().padStart(2, "0")).join(" · ")}
                      {is535 && portfolioMetrics.anchorSpecial
                        ? ` + ĐB ${portfolioMetrics.anchorSpecial.toString().padStart(2, "0")}`
                        : ""}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Nổ 1–2 số neo là kích hoạt trúng dây chuyền
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">Trúng Giải Giữ Vốn (100 kỳ)</div>
                    <div className="text-lg font-black text-emerald-400 font-mono tabular-nums">
                      {portfolioMetrics.historicalPortfolioBacktest?.tier1CapitalHits || 0} lượt trúng
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Tỷ lệ có giải: {portfolioMetrics.historicalPortfolioBacktest?.winRatePercent || 0}% số kỳ
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">Cầu Nối Giải Cao & Độc Đắc</div>
                    <div className="text-lg font-black text-sky-300 font-mono tabular-nums">
                      {(portfolioMetrics.historicalPortfolioBacktest?.tier2MidPrizeHits || 0) +
                        (portfolioMetrics.historicalPortfolioBacktest?.tier3JackpotHits || 0)}{" "}
                      lượt (4–6 số)
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Độ phủ lồng cầu: {portfolioMetrics.totalDistinctNumbers}/{maxNum} số ({portfolioMetrics.coveragePercent}%)
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                    <div className="text-xs text-slate-400 mb-1">Kỳ Khớp Cao Nhất Gần Đây</div>
                    <div className="text-lg font-black text-slate-100 font-mono tabular-nums">
                      {portfolioMetrics.historicalPortfolioBacktest?.bestDrawMatch
                        ? `Kỳ #${portfolioMetrics.historicalPortfolioBacktest.bestDrawMatch.drawId} (${portfolioMetrics.historicalPortfolioBacktest.bestDrawMatch.matchedCount}/${is535 ? 5 : 6} số)`
                        : "Đang đối chiếu"}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {portfolioMetrics.historicalPortfolioBacktest?.bestDrawMatch?.date || "Dữ liệu 100% thực tế"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEPPED TICKET CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {soloTickets.map((t, idx) => {
                const tierIdx = t.steppedTier?.tierIndex || (idx < 2 ? 1 : idx < 4 ? 2 : 3);
                const tierColor =
                  tierIdx === 1
                    ? "text-emerald-400"
                    : tierIdx === 2
                    ? "text-sky-400"
                    : "text-amber-400";

                const specVal = is535 ? ((t as any).specialNumber ?? (t as any).special) : undefined;

                return (
                  <div
                    key={idx}
                    className="bg-slate-900 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl flex flex-col justify-between transition-colors"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono tabular-nums font-bold text-slate-200">
                            Vé #{idx + 1} ({t.numbers.length} số{is535 && specVal !== undefined ? " + 1 ĐB" : ""})
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className={`font-bold ${tierColor}`}>
                            {t.steppedTier?.name || t.tacticalRole?.name || "Chiến Thuật Bậc Thang"}
                          </span>
                        </div>

                        <button
                          onClick={() => onNavigateBacktest(t.numbers, specVal)}
                          className="text-xs font-semibold text-slate-400 hover:text-emerald-400 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Dò Backtest</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Target Prize Ladder */}
                      <div className="text-xs text-slate-400 mb-4 flex items-center gap-2">
                        <span>Mục tiêu: <strong className="text-slate-200">{t.steppedTier?.targetPrizes || "Giải Phụ → Giải Đặc Biệt"}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-amber-300">Điểm dự báo {t.qualityScore || 92}/100</span>
                      </div>

                      {/* Balls Row */}
                      <div className="flex items-center gap-2.5 flex-wrap mb-4">
                        {t.numbers.map((n, i) => {
                          const isAnchor = activeAnchorSet.has(n);
                          return (
                            <div
                              key={i}
                              title={isAnchor ? "Số Hạt Nhân Mỏ Neo Khóa Xuyên Suốt" : "Số Phối Hợp Bậc Thang"}
                              className={`w-11 h-11 rounded-full font-mono tabular-nums font-black text-sm flex flex-col items-center justify-center border transition-transform ${
                                isAnchor
                                  ? "bg-amber-500/20 border-amber-400 text-amber-200"
                                  : "bg-slate-950 border-slate-700 text-slate-100"
                              }`}
                            >
                              <span>{n.toString().padStart(2, "0")}</span>
                              {isAnchor && (
                                <span className="text-[8px] font-sans font-bold text-amber-400 leading-none">
                                  NEO
                                </span>
                              )}
                            </div>
                          );
                        })}

                        {is535 && specVal !== undefined && (
                          <div
                            title="Số Đặc Biệt Lotto 5/35 (Từ 01-12)"
                            className="w-11 h-11 rounded-full bg-rose-500/20 border border-rose-400 flex flex-col items-center justify-center font-mono tabular-nums font-black text-sm text-rose-200 ml-1"
                          >
                            <span>{(specVal as number).toString().padStart(2, "0")}</span>
                            <span className="text-[8px] font-sans font-bold text-rose-300 leading-none">
                              ĐB
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
                      <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400 font-mono tabular-nums mb-3">
                        <span>Tổng: <strong className="text-slate-200">{t.sum}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span>Chẵn/Lẻ: <strong className="text-slate-200">{t.oddEven}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span>Thấp/Cao: <strong className="text-slate-200">{t.highLow}</strong></span>
                        <span aria-hidden="true">·</span>
                        <span>Hàng chục: <strong className="text-slate-200">{t.decadeSpread || 3}</strong></span>
                      </div>
                    </div>

                    {/* Concise Stepped Rationale */}
                    <div className="space-y-1 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
                      {t.tacticalNotes?.slice(0, 3).map((note, j) => (
                        <div key={j} className="leading-relaxed">
                          <span className="text-slate-500 mr-1.5">•</span>
                          <span className={j === 0 ? "text-slate-200 font-medium" : ""}>{note}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {playMode === "syndicate" && baoResult && !isGenerating && (
          <motion.div
            key="syndicate-results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <div className="text-xs font-semibold text-amber-400">
                  Dự Báo Điểm Rơi Kỳ Tiếp Theo (#{baoResult.targetDrawInfo?.predictedDrawId || "Mới nhất"}) · Phân Tầng 3 Miền Chuẩn Vietlott · {productName}
                </div>
                <h3 className="text-lg font-bold text-slate-100 mt-0.5">
                  Bộ Số {baoType === "bao5_spec" ? "5 Số Chính + Bao ĐB" : baoType.toUpperCase()} ({baoResult.baoNumbers.length} Số Chính
                  {is535 && baoResult.specialNumber !== undefined
                    ? ` + ${Array.isArray(baoResult.specialNumber) ? baoResult.specialNumber.length : 1} Số Đặc Biệt`
                    : ""}
                  {baoResult.backtestResult?.ticketsPerDraw
                    ? ` · Tương đương ${baoResult.backtestResult.ticketsPerDraw} vé đơn`
                    : ""}
                  )
                </h3>
              </div>
              <button
                onClick={() => onNavigateBacktest(baoResult.baoNumbers, baoResult.specialNumber)}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Kiểm Định Bộ Vé Bao Trong Lịch Sử</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* CLEAR SEPARATION OF MAIN BALLS VS SPECIAL BALLS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-amber-400">
                    Bóng Chính Dự Báo Kỳ #{baoResult.targetDrawInfo?.predictedDrawId || "Tới"} (Đúng {baoResult.baoNumbers.length} số từ 01–{maxNum})
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Bậc 1 (Mỏ Neo) + Bậc 2 (Cầu Kẹp/Rỗng) + Bậc 3 (Nhịp Nhảy)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {baoResult.baoNumbers.map((n, i) => {
                    const detail = (baoResult as any).ballForecastDetails?.find((d: any) => d.number === n);
                    const isTier1 = detail?.tier === 1 || String(detail?.roleLabel || "").includes("Bậc 1");
                    const isTier2 = detail?.tier === 2 || String(detail?.roleLabel || "").includes("Bậc 2");
                    const isActualHit = baoResult.actualDrawComparison?.matchedMain.includes(n);
                    return (
                      <div
                        key={i}
                        className={`w-12 h-12 rounded-full flex flex-col items-center justify-center font-mono tabular-nums font-black text-base border ${
                          isActualHit
                            ? "bg-emerald-500/25 border-emerald-400 text-emerald-200"
                            : isTier1
                            ? "bg-amber-500/20 border-amber-400 text-amber-200"
                            : "bg-slate-900 border-amber-400/50 text-amber-300"
                        }`}
                      >
                        <span>{n.toString().padStart(2, "0")}</span>
                        <span className={`text-[8px] font-sans font-bold leading-none ${isActualHit ? "text-emerald-300" : "text-slate-400"}`}>
                          {isActualHit ? "TRÚNG" : isTier1 ? "BẬC 1" : isTier2 ? "BẬC 2" : "BẬC 3"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {is535 ? (
                <div className="bg-slate-950 border border-rose-500/30 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-rose-300">
                        Bóng Đặc Biệt (Từ 01–12)
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {Array.isArray(baoResult.specialNumber)
                          ? `Bao ${baoResult.specialNumber.length} số ĐB`
                          : "Chuẩn 1 số ĐB"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {(Array.isArray(baoResult.specialNumber)
                        ? baoResult.specialNumber
                        : baoResult.specialNumber !== undefined
                        ? [baoResult.specialNumber]
                        : [11]
                      ).map((sn: number, i: number) => {
                        const isSpecHit = baoResult.actualDrawComparison?.actualSpecial === sn;
                        return (
                          <div
                            key={"spec-" + i}
                            className={`w-12 h-12 rounded-full flex flex-col items-center justify-center font-mono tabular-nums font-black text-base border ${
                              isSpecHit
                                ? "bg-emerald-500/25 border-emerald-400 text-emerald-200"
                                : "bg-rose-500/20 border-rose-400 text-rose-200"
                            }`}
                          >
                            <span>{sn.toString().padStart(2, "0")}</span>
                            <span className={`text-[8px] font-sans font-bold leading-none ${isSpecHit ? "text-emerald-300" : "text-rose-300"}`}>
                              {isSpecHit ? "TRÚNG" : "ĐB"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-800/80">
                    Lotto 5/35 tách riêng 5 số chính (01–35) và 1 số Đặc Biệt (01–12) theo Cầu Đồng Hành Số Chính + Lặp Kép ĐB.
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-emerald-400 mb-1">
                      Quy Chuẩn Vé Bao {productName}
                    </div>
                    <div className="text-sm font-bold text-slate-100 font-mono tabular-nums">
                      {baoResult.baoNumbers.length} số chính = {baoResult.backtestResult?.ticketsPerDraw || 7} tổ hợp vé 6 số
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      Vé {productName} không chọn số phụ riêng: khi lồng cầu quay ra 6 số chính + 1 số đặc biệt, hệ thống tự động đối chiếu {baoResult.baoNumbers.length} số trong gói Bao để ăn liên hoàn Jackpot 1, Jackpot 2, Giải Nhất, Nhì, Ba.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 3-SCENARIO TACTICAL BAO MATRIX FOR THE UPCOMING DRAW */}
            {Array.isArray((baoResult as any).alternativeBaoScenarios) &&
              (baoResult as any).alternativeBaoScenarios.length > 0 && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-amber-400">
                        Ma Trận 3 Kịch Bản Thực Chiến Đón Lỏng Kỳ #{baoResult.targetDrawInfo?.predictedDrawId || "Tới"} (Chống Lọt Lưới Khi Lồng Cầu Nén Cực Đoan)
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Thay vì phụ thuộc duy nhất 1 khuôn cân bằng cứng nhắc, hệ thống tách 3 thế trận thực tế của lồng cầu cho kỳ tiếp theo:
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    {(baoResult as any).alternativeBaoScenarios.map((sc: any, idx: number) => (
                      <div
                        key={sc.id || idx}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                          idx === 0
                            ? "bg-amber-500/10 border-amber-500/40"
                            : idx === 1
                            ? "bg-sky-500/10 border-sky-500/30"
                            : "bg-emerald-500/10 border-emerald-500/30"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-mono font-bold tracking-wider uppercase ${
                                idx === 0 ? "text-amber-300" : idx === 1 ? "text-sky-300" : "text-emerald-300"
                              }`}
                            >
                              {sc.badge}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">
                              Tổng {sc.sum} · {sc.oddEven} · {sc.lowHigh}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-100">{sc.title}</div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {(sc.numbers || []).map((num: number) => (
                              <span
                                key={num}
                                className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700 text-slate-100 font-mono tabular-nums font-black text-xs flex items-center justify-center"
                              >
                                {num.toString().padStart(2, "0")}
                              </span>
                            ))}
                            {is535 && sc.specialNumber !== undefined && (
                              <span
                                title={sc.specialReason || "Số Đặc Biệt"}
                                className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-400 text-rose-200 font-mono tabular-nums font-black text-xs flex items-center justify-center ml-0.5"
                              >
                                {Number(sc.specialNumber).toString().padStart(2, "0")}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed pt-1">{sc.tacticalTrigger}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                          <span className="text-slate-400 truncate max-w-[68%]">
                            {is535 && sc.specialNumber !== undefined
                              ? `ĐB ${Number(sc.specialNumber).toString().padStart(2, "0")}: ${sc.specialReason || "Đồng bộ cầu"}`
                              : "Tổ hợp Bao chuẩn"}
                          </span>
                          <button
                            onClick={() => onNavigateBacktest(sc.numbers, sc.specialNumber)}
                            className="font-bold text-amber-400 hover:text-amber-300 shrink-0 flex items-center gap-1"
                          >
                            <span>Dò kịch bản</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* PER-BALL FORWARD PREDICTION TABLE */}
            {(baoResult as any).ballForecastDetails && (baoResult as any).ballForecastDetails.length > 0 && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-200">
                    Bảng Dự Báo Điểm Rơi Từng Quả Bóng Trong Gói Bao Cho Kỳ Tiếp Theo
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Xác suất có điều kiện P(n | Kỳ trước) & Nhịp chu kỳ chuẩn
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(baoResult as any).ballForecastDetails.map((item: any) => (
                    <div
                      key={item.number}
                      className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 flex items-start gap-3"
                    >
                      <span className="w-9 h-9 rounded-full bg-slate-950 border border-amber-400/50 text-amber-300 font-mono tabular-nums font-bold text-xs flex items-center justify-center shrink-0">
                        {item.number.toString().padStart(2, "0")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-200 truncate">
                            {item.roleLabel || `Bậc ${item.tier}`}
                          </span>
                          <span className="font-mono tabular-nums text-emerald-400 font-bold shrink-0">
                            XS {item.transitionProbPercent}%
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                          Nghỉ {item.drawsAgo} kỳ / Chu kỳ {item.avgCycleGap} kỳ
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1 line-clamp-1">
                          {item.predictiveDetail}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* RECOMMENDED CORE SINGLE TICKETS EXTRACTED FROM BAO */}
            {(baoResult as any).recommendedCoreTickets && (baoResult as any).recommendedCoreTickets.length > 0 && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-emerald-400">
                      Dàn Vé Đơn Mũi Nhọn Tách Ra Từ Gói Bao (Dành Cho Người Muốn Mua Lẻ Tiết Kiệm Vốn)
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Nếu không mua trọn gói Bao, bạn có thể đánh trực tiếp các tổ hợp vé đơn có điểm dự báo cao nhất nằm trong lòng gói Bao này:
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(baoResult as any).recommendedCoreTickets.map((ct: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-[11px] text-slate-400 font-medium mb-1 line-clamp-1">
                          {ct.purpose || `Vé tách #${idx + 1}`}
                        </div>
                        <div className="flex items-center gap-1.5 font-mono tabular-nums font-bold text-xs text-slate-100">
                          {ct.numbers.map((n: number) => n.toString().padStart(2, "0")).join(" - ")}
                          {is535 && ct.specialNumber !== undefined && (
                            <span className="text-rose-300 ml-1">
                              + ĐB {ct.specialNumber.toString().padStart(2, "0")}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => onNavigateBacktest(ct.numbers, ct.specialNumber)}
                        className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 shrink-0"
                      >
                        Dò vé
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300">
                  Chiến lược Dự Báo & Phân Tầng Giải Thưởng
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-400">
                  {(Array.isArray(baoResult.breakdown)
                    ? baoResult.breakdown
                    : baoResult.breakdown?.theoreticalNotes || []
                  ).map((b: string, i: number) => (
                    <li key={i} className="leading-relaxed">
                      • {b}
                    </li>
                  ))}
                </ul>
              </div>

              {baoResult.backtestResult && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-300">
                    Hiệu suất kiểm chứng bộ số trên toàn bộ lịch sử ({baoResult.backtestResult.totalDraws} kỳ)
                  </h4>
                  <div className="flex justify-between items-center text-xs font-mono tabular-nums">
                    <span className="text-slate-400">Số vé đơn quy đổi mỗi kỳ:</span>
                    <span className="font-bold text-slate-200">
                      {baoResult.backtestResult.ticketsPerDraw} vé ({baoResult.backtestResult.costPerDraw?.toLocaleString()}đ)
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-mono tabular-nums">
                    <span className="text-slate-400">Tỷ suất thu hồi vốn (ROI):</span>
                    <span className="font-bold text-emerald-400">
                      {baoResult.backtestResult.roiPercent}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-mono tabular-nums">
                    <span className="text-slate-400">Số kỳ trúng giải:</span>
                    <span className="text-amber-300 font-bold">
                      {baoResult.backtestResult.winCount} kỳ ({baoResult.backtestResult.winRatePercent}%)
                    </span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
