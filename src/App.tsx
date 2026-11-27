import React, { useState, useEffect, useMemo } from "react";
import { 
  TrendingUp, 
  Sparkles, 
  History, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  Award, 
  FileText, 
  RefreshCw, 
  Info,
  Layers,
  Flame,
  Snowflake,
  Hash,
  SlidersHorizontal,
  Copy,
  Download,
  CheckCircle2,
  Clock,
  Grid,
  ShieldAlert,
  PieChart,
  BarChart2,
  Target,
  ArrowUpDown,
  Filter,
  Zap,
  PlusCircle,
  Binary,
  Compass
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Draw, 
  NumberStat, 
  ProductType, 
  DashboardStats, 
  PredictStrategyType, 
  TicketPrediction,
  PairStat,
  OverdueStat,
  TrendMetrics,
  BacktestResult,
  SyncEngineStatus,
  SyncProductStatus
} from "./types";
import { JackpotHunterView } from "./components/JackpotHunterView";
import { DataInsightsView } from "./components/DataInsightsView";
import { BacktestSimView } from "./components/BacktestSimView";
import { DrawEntryModal } from "./components/DrawEntryModal";
import { Bingo18View } from "./components/Bingo18View";
import { DrawArchetypeForecasterView } from "./components/DrawArchetypeForecasterView";
import { TraditionalLotteryView } from "./components/TraditionalLotteryView";
import { ErrorBoundary } from "./components/ErrorBoundary";

export default function App() {
  const [product, setProduct] = useState<ProductType>("power655");
  const [activeTab, setActiveTab] = useState<
    "jackpot_hunter" | "data_insights" | "backtest_sim" | string
  >("jackpot_hunter");
  const [selectedRegimeForHunter, setSelectedRegimeForHunter] = useState<string>("auto_forecast");
  const [lockedAnchorsForHunter, setLockedAnchorsForHunter] = useState<number[]>([]);
  
  // Data loading states
  const [draws, setDraws] = useState<Draw[]>([]);
  const [totalDrawCount, setTotalDrawCount] = useState<number>(0);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPredicting, setIsPredicting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Manual Draw Entry Modal
  const [isEntryModalOpen, setIsEntryModalOpen] = useState<boolean>(false);

  // Pagination & Search States
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const drawsPerPage = 12;

  // Stats filter (window)
  const [statsWindow, setStatsWindow] = useState<"allTime" | "last15d" | "last30d" | "last60d" | "last90d">("allTime");
  const [statsSort, setStatsSort] = useState<"number" | "frequency">("number");

  // Generator settings & Smart Filters
  const [predictStrategy, setPredictStrategy] = useState<PredictStrategyType>("ai_adaptive");
  const [predictCount, setPredictCount] = useState<number>(5);
  const [predictWindow, setPredictWindow] = useState<number>(90);
  const [predictedTickets, setPredictedTickets] = useState<TicketPrediction[]>([]);
  
  // Smart Generator Filters state
  const [minSum, setMinSum] = useState<number>(50);
  const [maxSum, setMaxSum] = useState<number>(220);
  const [maxConsecutive, setMaxConsecutive] = useState<number>(2);
  const [oddEvenPreference, setOddEvenPreference] = useState<"any" | "balanced" | "mostly_odd" | "mostly_even">("any");
  const [showFilterPanel, setShowFilterPanel] = useState<boolean>(false);

  // Backtest State
  const [backtestNumbers, setBacktestNumbers] = useState<number[]>([]);
  const [backtestSpecial, setBacktestSpecial] = useState<number | number[] | undefined>(undefined);
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [isBacktesting, setIsBacktesting] = useState<boolean>(false);

  // Evaluator prefill state
  const [evaluatorNumbers, setEvaluatorNumbers] = useState<number[]>([]);
  const [evaluatorSpecial, setEvaluatorSpecial] = useState<number | undefined>(undefined);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Reset backtest & locked anchors selection when product changes
  useEffect(() => {
    setBacktestNumbers([]);
    setBacktestSpecial(undefined);
    setBacktestResult(null);
    setLockedAnchorsForHunter([]);
  }, [product]);

  // Sync state
  const [syncStatus, setSyncStatus] = useState<SyncEngineStatus | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Fetch initial data
  const fetchData = async (currentProduct: ProductType) => {
    setIsLoading(true);
    setError(null);
    try {
      if (currentProduct === "xstt") {
        setIsLoading(false);
        return;
      }

      if (currentProduct === "bingo18") {
        const [drawsRes, syncRes] = await Promise.all([
          fetch(`/api/draws/bingo18?limit=500`),
          fetch(`/api/sync-status`)
        ]);

        if (!drawsRes.ok) {
          throw new Error("Không thể kết nối tới cơ sở dữ liệu Bingo 18.");
        }

        const drawsData = await drawsRes.json();
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          setSyncStatus(syncData);
        }

        setDraws(drawsData.draws || []);
        setTotalDrawCount(drawsData.totalCount || 0);
        setCurrentPage(1);
        return;
      }

      const [drawsRes, statsRes, syncRes] = await Promise.all([
        fetch(`/api/draws/${currentProduct}?limit=500`),
        fetch(`/api/stats/${currentProduct}`),
        fetch(`/api/sync-status`)
      ]);

      if (!drawsRes.ok || !statsRes.ok) {
        throw new Error("Không thể kết nối tới cơ sở dữ liệu lịch sử Vietlott.");
      }

      const drawsData = await drawsRes.json();
      const statsData = await statsRes.json();
      if (syncRes.ok) {
        const syncData = await syncRes.json();
        setSyncStatus(syncData);
      }

      setDraws(drawsData.draws || []);
      setTotalDrawCount(drawsData.totalCount || 0);
      setStats({
        allTime: statsData.allTime || [],
        last15d: statsData.last15d || [],
        last30d: statsData.last30d || [],
        last60d: statsData.last60d || [],
        last90d: statsData.last90d || [],
        specialAllTime: statsData.specialAllTime,
        specialLast15d: statsData.specialLast15d,
        specialLast30d: statsData.specialLast30d,
        specialLast60d: statsData.specialLast60d,
        specialLast90d: statsData.specialLast90d,
        pairs: statsData.pairs || [],
        overdue: statsData.overdue || [],
        trends: statsData.trends || { avgSum: 0, oddCount: 0, evenCount: 0, highCount: 0, lowCount: 0, sumHistory: [] },
        patternAnalysis: statsData.patternAnalysis,
        gershgorin: statsData.gershgorin
      });
      
      setCurrentPage(1);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Đã xảy ra lỗi khi tải dữ liệu.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/sync-data", { method: "POST" });
      if (!res.ok) throw new Error("Đồng bộ thất bại");
      const data = await res.json();
      if (data.status) {
        setSyncStatus(data.status);
      }
      await fetchData(product);
      showToast("🟢 Dữ liệu lịch sử 6/45, 6/55 & 5/35 đã được đồng bộ 100% mới nhất!");
    } catch (e: any) {
      showToast("❌ Không thể đồng bộ: " + (e.message || "Lỗi mạng"));
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchData(product);
  }, [product]);

  // Generate predictions via Backend API with filters
  const handleGeneratePredictions = async () => {
    setIsPredicting(true);
    try {
      const res = await fetch(`/api/predict/${product}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          strategy: predictStrategy,
          count: predictCount,
          windowDays: predictStrategy !== "random" ? predictWindow : undefined,
          filters: {
            minSum,
            maxSum,
            maxConsecutive,
            oddEvenPreference
          }
        }),
      });

      if (!res.ok) {
        throw new Error("Không thể tạo thuật toán dự đoán.");
      }

      const data = await res.json();
      setPredictedTickets(data.tickets);
      showToast(`Đã tạo thành công ${data.tickets.length} bộ số thông minh!`);
    } catch (err: any) {
      console.error(err);
      setError("Lỗi khi tạo vé số dự đoán.");
    } finally {
      setIsPredicting(false);
    }
  };

  // Copy tickets to clipboard with full metrics
  const handleCopyTickets = () => {
    if (predictedTickets.length === 0) return;
    const text = predictedTickets.map((t, idx) => {
      const mainStr = t.numbers.map(n => n.toString().padStart(2, '0')).join(' - ');
      const specStr = t.specialNumber !== undefined ? ` | [Số ĐB: ${t.specialNumber.toString().padStart(2, '0')}]` : '';
      const scoreStr = t.qualityScore ? ` [Điểm: ${t.qualityScore}/100 - Hạng ${t.grade || 'A+'}]` : '';
      const notes = t.tacticalNotes && t.tacticalNotes.length > 0 ? `\n   ↳ ${t.tacticalNotes.join('\n   ↳ ')}` : '';
      return `Bộ #${idx + 1} (${t.strategyLabel || t.strategy.toUpperCase()})${scoreStr}: ${mainStr}${specStr}${notes}`;
    }).join('\n\n');

    navigator.clipboard.writeText(text);
    showToast("Đã sao chép tất cả vé và phân tích vào Bộ nhớ tạm (Clipboard)!");
  };

  // Download tickets as TXT
  const handleDownloadTxt = () => {
    if (predictedTickets.length === 0) return;
    const lines = [
      `=============================================================`,
      ` BỘ SỐ DỰ ĐOÁN THÔNG MINH VIETLOTT ${product.toUpperCase()}`,
      ` Thời gian tạo: ${new Date().toLocaleString('vi-VN')}`,
      ` Chiến lược: ${predictStrategy.toUpperCase()}`,
      `=============================================================`,
      ``,
      ...predictedTickets.map((t, idx) => {
        const mainStr = t.numbers.map(n => n.toString().padStart(2, '0')).join(' - ');
        const specStr = t.specialNumber !== undefined ? ` | Số Đặc Biệt: ${t.specialNumber.toString().padStart(2, '0')}` : '';
        const scoreStr = t.qualityScore ? `\n  - Đánh Giá Chất Lượng: ${t.qualityScore}/100 (Hạng ${t.grade})` : '';
        const statStr = t.sum ? `\n  - Tổng Điểm: ${t.sum} | Cơ Cấu: ${t.oddEven} | Phân Bổ: ${t.highLow}` : '';
        const notesStr = t.tacticalNotes && t.tacticalNotes.length > 0 
          ? `\n  - Cơ sở định hướng:\n` + t.tacticalNotes.map(n => `    * ${n}`).join('\n')
          : '';
        return `VÉ #${idx + 1} [${t.strategyLabel || t.strategy}]: ${mainStr}${specStr}${scoreStr}${statStr}${notesStr}\n-------------------------------------------------------------`;
      })
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Vietlott_${product}_${Date.now()}.txt`;
    a.click();
    showToast("Đã xuất và tải về file TXT thành công!");
  };

  // Download tickets as CSV
  const handleDownloadCsv = () => {
    if (predictedTickets.length === 0) return;
    const rows = [
      ["Stub_ID", "Strategy", "Quality_Score", "Grade", "Main_Numbers", "Special_Number", "Sum", "Odd_Even", "High_Low", "Tactical_Notes"],
      ...predictedTickets.map(t => [
        t.id,
        `"${t.strategyLabel || t.strategy}"`,
        t.qualityScore || "",
        t.grade || "",
        `"${t.numbers.map(n => n.toString().padStart(2, '0')).join('-')}"`,
        t.specialNumber ?? "",
        t.sum || "",
        `"${t.oddEven || ""}"`,
        `"${t.highLow || ""}"`,
        `"${(t.tacticalNotes || []).join(' | ')}"`
      ])
    ];
    const csvContent = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Vietlott_${product}_${Date.now()}.csv`;
    a.click();
    showToast("Đã xuất và tải về file CSV thành công!");
  };

  // Run Backtest against dataset
  const handleRunBacktest = async (numsToTest?: number[], specToTest?: number) => {
    const numbers = numsToTest || backtestNumbers;
    const specialNumber = specToTest !== undefined ? specToTest : backtestSpecial;

    const mainNeeded = product === "lotto535" ? 5 : 6;
    if (numbers.length !== mainNeeded) {
      showToast(`Vui lòng chọn đủ ${mainNeeded} số chính!`);
      return;
    }

    setIsBacktesting(true);
    try {
      const res = await fetch(`/api/backtest/${product}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numbers, specialNumber })
      });
      if (!res.ok) throw new Error("Không thể chạy đối chiếu lịch sử quay.");
      const data = await res.json();
      setBacktestResult(data);
      showToast("Hoàn tất đối chiếu toàn bộ dữ liệu lịch sử quay!");
    } catch (err: any) {
      console.error(err);
      setError("Lỗi khi chạy đối chiếu vé số với lịch sử.");
    } finally {
      setIsBacktesting(false);
    }
  };

  // Toggle selection for backtest ball
  const toggleBacktestNumber = (num: number) => {
    const mainNeeded = product === "lotto535" ? 5 : 6;
    if (backtestNumbers.includes(num)) {
      setBacktestNumbers(backtestNumbers.filter(n => n !== num));
    } else {
      if (backtestNumbers.length < mainNeeded) {
        setBacktestNumbers([...backtestNumbers, num].sort((a, b) => a - b));
      } else {
        showToast(`Đã chọn tối đa ${mainNeeded} số chính.`);
      }
    }
  };

  // Auto-generate some initial predictions when predictor tab is clicked
  useEffect(() => {
    if (activeTab === "predict" && predictedTickets.length === 0 && !isLoading && stats) {
      handleGeneratePredictions();
    }
  }, [activeTab, product]);

  // Active stat list based on window selection
  const activeStatsList = useMemo(() => {
    if (!stats) return [];
    switch (statsWindow) {
      case "last15d": return stats.last15d;
      case "last30d": return stats.last30d;
      case "last60d": return stats.last60d;
      case "last90d": return stats.last90d;
      default: return stats.allTime;
    }
  }, [stats, statsWindow]);

  // Active special stats list (for 5/35 special ball 1-12)
  const activeSpecialStatsList = useMemo(() => {
    if (!stats) return [];
    switch (statsWindow) {
      case "last15d": return stats.specialLast15d || [];
      case "last30d": return stats.specialLast30d || [];
      case "last60d": return stats.specialLast60d || [];
      case "last90d": return stats.specialLast90d || [];
      default: return stats.specialAllTime || [];
    }
  }, [stats, statsWindow]);

  // Sorted stats list
  const sortedStatsList = useMemo(() => {
    const list = [...activeStatsList];
    if (statsSort === "frequency") {
      return list.sort((a, b) => b.count - a.count);
    }
    return list.sort((a, b) => a.number - b.number);
  }, [activeStatsList, statsSort]);

  // Extracted metrics
  const metrics = useMemo(() => {
    if (!stats || activeStatsList.length === 0) return { hot: 0, cold: 0, hotSpecial: undefined, range: "N/A" };
    
    const sortedAllTime = [...stats.allTime].sort((a, b) => b.count - a.count);
    const hot = sortedAllTime[0]?.number || 0;
    const cold = sortedAllTime[sortedAllTime.length - 1]?.number || 0;

    let hotSpecial: number | undefined = undefined;
    if (stats.specialAllTime && stats.specialAllTime.length > 0) {
      const sortedSpecial = [...stats.specialAllTime].sort((a, b) => b.count - a.count);
      hotSpecial = sortedSpecial[0]?.number;
    }

    let dateRange = "N/A";
    if (draws.length > 0) {
      const oldest = draws[draws.length - 1].date;
      const newest = draws[0].date;
      const formatDate = (dStr: string) => {
        const d = new Date(dStr);
        return d.toLocaleDateString("vi-VN", { year: "numeric", month: "short", day: "numeric" });
      };
      dateRange = `${formatDate(oldest)} — ${formatDate(newest)}`;
    }

    return { hot, cold, hotSpecial, range: dateRange };
  }, [stats, draws]);

  // Filter draws by search
  const filteredDraws = useMemo(() => {
    if (!searchTerm.trim()) return draws;
    const lower = searchTerm.toLowerCase().trim();
    return draws.filter(
      (d) => d.id.includes(lower) || d.date.includes(lower) || d.result.some(num => num.toString() === lower)
    );
  }, [draws, searchTerm]);

  // Paginated draws
  const paginatedDraws = useMemo(() => {
    const startIndex = (currentPage - 1) * drawsPerPage;
    return filteredDraws.slice(startIndex, startIndex + drawsPerPage);
  }, [filteredDraws, currentPage]);

  const totalPages = Math.ceil(filteredDraws.length / drawsPerPage);

  const maxNum = product === "power645" ? 45 : product === "power655" ? 55 : 35;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased relative">
      
      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-5 right-5 z-50 bg-emerald-500 text-slate-950 px-4 py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-xl flex items-center gap-2 border border-emerald-400"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Banner / Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shadow-lg shadow-emerald-500/5">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                Vietlott Analytics & Predictor
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Phân tích dữ liệu lịch sử thực tế & tạo số thông minh cho Vietlott (Power 6/55, Power 6/45, Lotto 5/35)
              </p>
            </div>
          </div>

          {/* Product selector tabs */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800/60 w-full md:w-auto">
            <button
              onClick={() => setProduct("power655")}
              className={`flex-1 md:flex-initial px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-250 flex items-center justify-center gap-1.5 ${
                product === "power655"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/35 shadow-sm shadow-amber-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Award className="h-4 w-4 text-amber-500" />
              Power 6/55
            </button>
            <button
              onClick={() => setProduct("power645")}
              className={`flex-1 md:flex-initial px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-250 flex items-center justify-center gap-1.5 ${
                product === "power645"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 shadow-sm shadow-emerald-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Award className="h-4 w-4 text-emerald-400" />
              Power 6/45
            </button>
            <button
              onClick={() => setProduct("lotto535")}
              className={`flex-1 md:flex-initial px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-250 flex items-center justify-center gap-1.5 ${
                product === "lotto535"
                  ? "bg-purple-500/15 text-purple-300 border border-purple-500/35 shadow-sm shadow-purple-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Award className="h-4 w-4 text-purple-400" />
              Lotto 5/35
            </button>
            <button
              onClick={() => setProduct("xstt")}
              className={`flex-1 md:flex-initial px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all duration-250 flex items-center justify-center gap-1.5 ${
                product === "xstt"
                  ? "bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/25 font-black"
                  : "text-amber-400 hover:text-amber-300 hover:bg-slate-900 border border-amber-500/30"
              }`}
            >
              <Sparkles className={`h-4 w-4 ${product === "xstt" ? "text-slate-950" : "text-amber-400"}`} />
              Vé Số Truyền Thống (XSKT)
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
        {/* Error Notice */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/35 rounded-xl text-rose-400 text-sm flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <Info className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => fetchData(product)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại kết nối</span>
            </button>
          </div>
        )}

        {/* Live Data Freshness & Sync Guarantee Banner */}
        {syncStatus && syncStatus.products[product] && (
          <div className="bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 shadow-lg shadow-emerald-950/20 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 flex-shrink-0 mt-0.5 sm:mt-0">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                    Dữ liệu luôn mới nhất 100%
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Đến kỳ #{syncStatus.products[product].latestDraw?.id || "--"} ({syncStatus.products[product].latestDraw?.date} {syncStatus.products[product].latestDraw?.period ? `lúc ${syncStatus.products[product].latestDraw?.period}` : ""})
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-xs text-slate-300 font-medium">
                    Kỳ quay liền trước (#{syncStatus.products[product].latestDraw?.id || "--"}):
                  </span>
                  {syncStatus.products[product].latestDraw && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {syncStatus.products[product].latestDraw?.result.slice(0, product === "lotto535" ? 5 : 6).map((b, i) => (
                        <span key={i} className="h-6 w-6 rounded-full bg-slate-950 border border-slate-700 text-slate-200 text-[11px] font-mono font-bold flex items-center justify-center">
                          {b.toString().padStart(2, "0")}
                        </span>
                      ))}
                      {product === "power655" && syncStatus.products[product].latestDraw?.result[6] && (
                        <span className="h-6 w-6 rounded-full bg-amber-500/20 border border-amber-500/60 text-amber-300 text-[11px] font-mono font-bold flex items-center justify-center" title="Số đặc biệt thứ 7">
                          {syncStatus.products[product].latestDraw?.result[6].toString().padStart(2, "0")}
                        </span>
                      )}
                      {product === "lotto535" && syncStatus.products[product].latestDraw?.result[5] && (
                        <span className="h-6 w-6 rounded-full bg-rose-500/20 border border-rose-500/60 text-rose-300 text-[11px] font-mono font-bold flex items-center justify-center" title="Số đặc biệt 1-12">
                          {syncStatus.products[product].latestDraw?.result[5].toString().padStart(2, "0")}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 border-slate-800/80 pt-3 lg:pt-0">
              <div className="text-left lg:text-right">
                <span className="text-[11px] text-slate-400 block font-medium">
                  Kỳ mở thưởng tiếp theo: <strong className="text-amber-300 font-mono">#{syncStatus.products[product].nextPeriodId || "--"}</strong>
                </span>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 font-mono mt-0.5">
                  <Clock className="h-3.5 w-3.5 text-amber-400" />
                  <span>{syncStatus.products[product].nextDrawTime}</span>
                  <span className="text-amber-400 text-[11px]">({syncStatus.products[product].nextDrawCountdown})</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEntryModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-all flex items-center gap-1.5 shadow-sm"
                  title="Nhập trực tiếp kết quả chính thức từ Vietlott"
                >
                  <PlusCircle className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Nhập KQ thực tế</span>
                </button>

                <button
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center gap-2 shadow-sm disabled:opacity-50"
                  title="Kiểm tra và đồng bộ dữ liệu kỳ quay mới nhất từ máy chủ"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${isSyncing ? "animate-spin" : ""}`} />
                  <span>{isSyncing ? "Đang đồng bộ..." : "Đồng bộ ngay"}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* If Traditional Lottery (XSKT) is selected, render dedicated Traditional Lottery Suite */}
        {product === "xstt" ? (
          <TraditionalLotteryView onToast={showToast} />
        ) : product === "bingo18" ? (
          <Bingo18View onSyncRequested={() => fetchData("bingo18")} />
        ) : (
          <>
            {/* Global Key Metrics Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tổng Kỳ Quay Historical</span>
              <FileText className="h-5 w-5 text-indigo-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold tracking-tight font-mono">
                {isLoading ? "---" : totalDrawCount}
              </span>
              <span className="text-xs text-slate-400">kỳ đã lưu</span>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Khung Thời Gian Dữ Liệu</span>
              <Calendar className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="mt-3">
              <span className="text-sm font-bold tracking-tight text-slate-200 font-mono block truncate">
                {isLoading ? "Đang tải..." : metrics.range}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Dữ liệu từ kỳ đầu tiên đến nay</span>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Số "Nóng" Nhất</span>
              <Flame className="h-5 w-5 text-amber-500" />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 font-extrabold font-mono text-lg flex items-center justify-center">
                {isLoading ? "--" : metrics.hot.toString().padStart(2, "0")}
              </div>
              <div>
                <span className="text-xs text-slate-300 font-medium block">Tần suất xuất hiện cao nhất</span>
                {metrics.hotSpecial !== undefined && (
                  <span className="text-[10px] text-rose-400 font-mono block">Số ĐB Nóng: #{metrics.hotSpecial}</span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Số "Lạnh" Nhất</span>
              <Snowflake className="h-5 w-5 text-sky-400" />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-sky-500/15 border border-sky-500/40 text-sky-400 font-extrabold font-mono text-lg flex items-center justify-center">
                {isLoading ? "--" : metrics.cold.toString().padStart(2, "0")}
              </div>
              <div>
                <span className="text-xs text-slate-400 block">Số ít về nhất</span>
                <span className="text-xs font-medium text-sky-400">Tiềm năng xuất hiện</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tab Navigation Controls - Consolidated into 3 Focused Pillars */}
        <div className="border-b border-slate-800/80 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex gap-6">
            <button
              onClick={() => setActiveTab("jackpot_hunter")}
              className={`pb-4 text-sm font-bold tracking-wide border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === "jackpot_hunter"
                  ? "border-amber-400 text-amber-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Zap className="h-4 w-4 text-amber-400 fill-amber-400/30" />
              1. Săn Vé Bậc Thang & Jackpot
              <span className="px-1.5 py-0.5 text-[10px] font-black uppercase bg-amber-400/20 text-amber-300 rounded border border-amber-400/40">
                TRỌNG TÂM
              </span>
            </button>

            <button
              onClick={() => setActiveTab("data_insights")}
              className={`pb-4 text-sm font-semibold tracking-wide border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === "data_insights" || activeTab === "archetype_forecaster" || activeTab === "stats" || activeTab === "pairs_overdue" || activeTab === "patterns"
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Compass className="h-4 w-4 text-emerald-400" />
              2. Phân Tích & Dự Báo Kỳ Tới (Markov + Hội Tụ)
            </button>

            <button
              onClick={() => setActiveTab("backtest_sim")}
              className={`pb-4 text-sm font-semibold tracking-wide border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === "backtest_sim" || activeTab === "history" || activeTab === "backtest" || activeTab === "simulation" || activeTab === "evaluator"
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Target className="h-4 w-4 text-indigo-400" />
              3. Dò Số, Kiểm Định Backtest & Lịch Sử (100% Thật)
            </button>
          </div>

          <div className="pb-4 text-xs text-slate-500 font-mono hidden lg:block">
            Phạm vi số: {product === "power655" ? "1 đến 55" : product === "power645" ? "1 đến 45" : "5/35 (Chính 1-35 + Đặc biệt 1-12)"}
          </div>
        </div>

        {/* Tab Content Display Area */}
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-4">
            <RefreshCw className="h-10 w-10 text-emerald-500 animate-spin" />
            <p className="text-sm text-slate-400 font-medium">Đang xử lý và phân tích dữ liệu lịch sử Vietlott...</p>
          </div>
        ) : (
          <div className="flex-1">
            <ErrorBoundary fallbackTitle="Không thể tải giao diện tab này">
              <AnimatePresence mode="wait">
              {/* PILLAR 1: STEPPED MULTI-TIER JACKPOT HUNTER */}
              {activeTab === "jackpot_hunter" && (
                <motion.div
                  key="jackpot-hunter-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <JackpotHunterView
                    product={product}
                    initialRegime={selectedRegimeForHunter}
                    externalLockedAnchors={lockedAnchorsForHunter}
                    onClearExternalAnchors={() => setLockedAnchorsForHunter([])}
                    onToast={showToast}
                    onNavigateBao={() => setActiveTab("jackpot_hunter")}
                    onNavigateEvaluator={(nums, spec) => {
                      setBacktestNumbers(nums);
                      setBacktestSpecial(spec);
                      setActiveTab("backtest_sim");
                    }}
                    onNavigateBacktest={(nums, spec) => {
                      setBacktestNumbers(nums);
                      if (spec !== undefined) {
                        setBacktestSpecial(spec);
                      }
                      setActiveTab("backtest_sim");
                    }}
                  />
                </motion.div>
              )}

              {/* PILLAR 2: UNIFIED MARKOV FORECAST & REAL DATA INSIGHTS */}
              {(activeTab === "data_insights" || activeTab === "archetype_forecaster" || activeTab === "stats" || activeTab === "pairs_overdue" || activeTab === "patterns") && (
                <motion.div
                  key="insights-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <DataInsightsView
                    product={product}
                    stats={stats}
                    isLoading={isLoading}
                    initialSection={activeTab === "patterns" ? "patterns" : activeTab === "pairs_overdue" ? "overdue" : "all"}
                    onToast={showToast}
                    onNavigateBacktest={(nums, spec) => {
                      setBacktestNumbers(nums);
                      if (spec !== undefined) setBacktestSpecial(spec);
                      setActiveTab("backtest_sim");
                    }}
                    onLockAnchorForHunter={(nums) => {
                      setLockedAnchorsForHunter((prev) => {
                        const merged = Array.from(new Set([...nums, ...prev])).slice(0, 3);
                        return merged;
                      });
                      setActiveTab("jackpot_hunter");
                      showToast(
                        `Đã khóa Số Neo [${nums.map(n => n.toString().padStart(2, "0")).join(", ")}] vào Săn Vé Bậc Thang!`
                      );
                    }}
                    onApplyRegimeToHunter={(regimeCode) => {
                      setSelectedRegimeForHunter(regimeCode);
                      setActiveTab("jackpot_hunter");
                    }}
                  />
                </motion.div>
              )}

              {/* PILLAR 3: UNIFIED BACKTEST PROVING & OFFICIAL DRAW HISTORY */}
              {(activeTab === "backtest_sim" || activeTab === "history" || activeTab === "backtest" || activeTab === "simulation" || activeTab === "evaluator") && (
                <motion.div
                  key="backtest-history-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-8"
                >
                  <BacktestSimView
                    product={product}
                    draws={draws}
                    initialNumbers={backtestNumbers}
                    initialSpecial={backtestSpecial}
                    onToast={showToast}
                  />

                  {/* Official Draw History Section */}
                  <div className="space-y-5 pt-4 border-t border-slate-800/80">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                          <History className="h-5 w-5 text-emerald-400" />
                          Bảng Kết Quả Mở Thưởng Chính Thức (100% Dữ Liệu Thật)
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Tra cứu nhanh theo mã kỳ quay, ngày mở thưởng hoặc bấm vào bất kỳ kỳ nào để nạp bộ số lên máy kiểm định Backtest phía trên
                        </p>
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800/80 flex flex-col sm:flex-row gap-4 items-center justify-between">
                      <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Tìm theo mã kỳ, ngày, hoặc quả bóng..."
                          value={searchTerm}
                          onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
                        />
                      </div>
                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="text-xs text-slate-400 font-mono tabular-nums">
                          Hiển thị {filteredDraws.length} kỳ quay kết quả
                        </div>
                        <button
                          onClick={() => setIsEntryModalOpen(true)}
                          className="px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>Nhập kết quả kỳ mới</span>
                        </button>
                      </div>
                    </div>

                    {/* Drawings List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {paginatedDraws.map((draw, idx) => {
                        const isLatest = currentPage === 1 && idx === 0 && !searchTerm;
                        return (
                          <div
                            key={draw.id}
                            className={`bg-slate-900/60 rounded-2xl p-5 hover:border-slate-700/80 transition-all flex flex-col justify-between shadow-sm relative ${
                              isLatest ? "border-2 border-emerald-500/60 shadow-md shadow-emerald-950/40 bg-slate-900/90" : "border border-slate-800/80"
                            }`}
                          >
                            <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 mb-4">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-slate-300 font-mono tabular-nums tracking-wider">
                                  KỲ QUAY #{draw.id}
                                </span>
                                {isLatest && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                    Mới nhất
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-mono tabular-nums text-slate-400">
                                {draw.date} {draw.period ? `(${draw.period})` : ""}
                              </span>
                            </div>

                            {/* Result Balls */}
                            <div className="flex flex-wrap gap-2 items-center justify-center py-2">
                              {draw.result.slice(0, product === "lotto535" ? 5 : 6).map((num, idx) => (
                                <div
                                  key={idx}
                                  className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full font-bold font-mono tabular-nums text-sm sm:text-base flex items-center justify-center border shadow-sm ${
                                    product === "power655"
                                      ? "bg-amber-500/10 text-amber-300 border-amber-500/35"
                                      : product === "lotto535"
                                        ? "bg-purple-500/10 text-purple-300 border-purple-500/35"
                                        : "bg-emerald-500/10 text-emerald-300 border-emerald-500/35"
                                  }`}
                                >
                                  {num.toString().padStart(2, "0")}
                                </div>
                              ))}

                              {/* Bonus ball for Power 6/55 or Special Ball for Lotto 5/35 */}
                              {product === "power655" && draw.result[6] !== undefined && (
                                <div
                                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full font-bold font-mono tabular-nums text-sm sm:text-base flex items-center justify-center border border-amber-500/50 bg-amber-500/20 text-amber-300 shadow-md shadow-amber-500/10"
                                  title="Bóng Đặc Biệt (Jackpot 2)"
                                >
                                  {draw.result[6].toString().padStart(2, "0")}
                                </div>
                              )}

                              {product === "lotto535" && draw.result[5] !== undefined && (
                                <div
                                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-full font-bold font-mono tabular-nums text-sm sm:text-base flex items-center justify-center border border-rose-500/50 bg-rose-500/20 text-rose-300 shadow-md shadow-rose-500/10"
                                  title="Số Đặc Biệt 5/35 (1-12)"
                                >
                                  {draw.result[5].toString().padStart(2, "0")}
                                </div>
                              )}
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-800/40 flex justify-between items-center text-[10px] text-slate-500">
                              <span>Vietlott Official Draw Data</span>
                              <button
                                onClick={() => {
                                  const main = draw.result.slice(0, product === "lotto535" ? 5 : 6);
                                  const spec = product === "lotto535" ? draw.result[5] : product === "power655" ? draw.result[6] : undefined;
                                  setBacktestNumbers(main);
                                  setBacktestSpecial(spec);
                                  window.scrollTo({ top: 0, behavior: "smooth" });
                                  showToast(`Đã nạp kỳ quay #${draw.id} vào máy Kiểm Định Backtest!`);
                                }}
                                className="text-emerald-400 hover:underline font-mono"
                              >
                                Nạp vào máy Backtest ↑
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Pagination Navigation */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
                        <button
                          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                        >
                          <ChevronLeft className="h-4 w-4" /> Trang Trước
                        </button>

                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          Trang {currentPage} / {totalPages}
                        </span>

                        <button
                          onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                        >
                          Trang Sau <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            </ErrorBoundary>
          </div>
        )}
        </>
      )}
      </main>

      {/* Manual Draw Entry Modal */}
      <DrawEntryModal
        isOpen={isEntryModalOpen}
        onClose={() => setIsEntryModalOpen(false)}
        product={product}
        onSaved={() => {
          fetchData(product);
        }}
        showToast={showToast}
        latestDraw={draws[0]}
      />

      {/* Elegant Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/20 py-8 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center gap-3">
          <p>
            Vietlott Statistics & Predictor Dashboard — Được thiết kế và vận hành trên môi trường AI Studio
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-[10px] text-slate-600 font-mono">
            <span>Dữ liệu lịch sử thực tế 100%</span>
            <span>•</span>
            <span>Tự động cập nhật 2 kỳ/ngày cho Lotto 5/35</span>
            <span>•</span>
            <span>Không khuyên dùng làm tư vấn cờ bạc</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
