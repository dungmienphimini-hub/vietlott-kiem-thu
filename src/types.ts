export interface Draw {
  date: string;
  id: string;
  period?: string;
  result: number[];
  page?: number;
  process_time?: string;
}

export interface NumberStat {
  number: number;
  count: number;
  percentage: number;
}

export type ProductType = "power655" | "power645" | "lotto535" | "bingo18" | "xstt";

export interface PairStat {
  pair: [number, number];
  count: number;
}

export interface OverdueStat {
  number: number;
  drawsAgo: number;
  lastDate: string;
}

export interface TrendMetrics {
  avgSum: number;
  oddCount: number;
  evenCount: number;
  highCount: number;
  lowCount: number;
  sumHistory: { drawId: string; date: string; sum: number }[];
}

export interface BacktestMatch {
  drawId: string;
  date: string;
  matchedNumbers: number[];
  matchedSpecial: boolean;
  prize: string;
}

export interface BacktestResult {
  totalDraws: number;
  totalDrawsTested?: number;
  jackpotHits: number;
  jackpot2Hits: number;
  firstPrizeHits: number;
  secondPrizeHits: number;
  thirdPrizeHits: number;
  fourthPrizeHits?: number;
  fifthPrizeHits?: number;
  consolationHits?: number;
  totalSpentVND?: number;
  totalWonVND?: number;
  netProfitVND?: number;
  roiPercent?: number;
  hitsSummary?: any;
  matches: BacktestMatch[];
}

export interface GeneratorFilters {
  minSum: number;
  maxSum: number;
  maxConsecutive: number;
  oddEvenPreference: "any" | "balanced" | "mostly_odd" | "mostly_even";
}

export interface DeltaStat {
  delta: number;
  count: number;
  percentage: number;
}

export interface DecadeStat {
  decade: string; // e.g. "01-09", "10-19", etc.
  count: number;
  percentage: number;
}

export interface TicketEvaluation {
  score: number; // 0 - 100
  grade: "A+" | "A" | "B" | "C" | "D";
  sum: number;
  sumRating: "Optimal" | "Suboptimal" | "Out of Bounds";
  oddEvenRatio: string;
  highLowRatio: string;
  deltas: number[];
  decadeSpread: Record<string, number>;
  maxConsecutive: number;
  repeatFromPreviousCount?: number;
  feedback: string[];
}

export interface GaussianBin {
  range: string;
  min: number;
  max: number;
  count: number;
  percentage: number;
  isGolden: boolean;
}

export interface PatternAnalysis {
  deltaStats: DeltaStat[];
  decadeStats: DecadeStat[];
  repeatStats: { repeatCount: number; frequency: number; percentage: number }[];
  avgSum: number;
  sumMin80: number;
  sumMax80: number;
  stdDev?: number;
  minSum?: number;
  maxSum?: number;
  avgDelta?: number;
  gaussianBins?: GaussianBin[];
}

export interface GershgorinDisc {
  number: number;
  center: number;
  radius: number;
  ratio: number;
  type: "core" | "resonance" | "isolate" | "balanced";
  topPairs: number[];
}

export interface DashboardStats {
  allTime: NumberStat[];
  last15d: NumberStat[];
  last30d: NumberStat[];
  last60d: NumberStat[];
  last90d: NumberStat[];
  specialAllTime?: NumberStat[];
  specialLast15d?: NumberStat[];
  specialLast30d?: NumberStat[];
  specialLast60d?: NumberStat[];
  specialLast90d?: NumberStat[];
  pairs?: PairStat[];
  overdue?: OverdueStat[];
  trends?: TrendMetrics;
  patternAnalysis?: PatternAnalysis;
  gershgorin?: GershgorinDisc[];
}

export type PredictStrategyType = 
  | "low_tier_max_hit"
  | "high_tier_concentrated"
  | "ai_adaptive" 
  | "barbell_portfolio"
  | "momentum_wave" 
  | "mean_reversion" 
  | "clique_matrix" 
  | "golden_ratio" 
  | "smart_covering" 
  | "weighted" 
  | "random";

export type BaoType = "bao4" | "bao5" | "bao6" | "bao7" | "bao8" | "bao9" | "bao10" | "bao11" | "bao12" | "bao13" | "bao14" | "bao15" | "bao18";

export interface BaoBacktestResult {
  baoType: BaoType;
  baoNumbers: number[];
  specialNumber?: number | number[];
  totalSubTickets: number;
  ticketPriceVND: number;
  totalCostPerDrawVND: number;
  totalDrawsTested: number;
  totalSpentVND: number;
  totalWonVND: number;
  netProfitVND: number;
  roiPercent: number;
  hitsSummary: {
    jackpot1Count: number;
    jackpot2Count: number;
    prize1Count: number;
    prize2Count: number;
    prize3Count: number;
  };
  matches: {
    drawId: string;
    date: string;
    matchedNumbers: number[];
    matchedCount: number;
    matchedSpecial: boolean;
    breakdown: {
      jackpot1: number;
      jackpot2: number;
      prize1: number;
      prize2: number;
      prize3: number;
    };
    totalWonInDrawVND: number;
  }[];
}

export interface BaoTargetRoiResult {
  targetRoiPercent: number;
  baoType: BaoType;
  candidates: {
    result: BaoBacktestResult;
    roiDiff: number;
  }[];
}

export interface BaoOptimizedResult {
  baoNumbers: number[];
  specialNumber?: number | number[];
  breakdown: {
    qualityScore: number;
    ratingGrade: string;
    deltaAvg: number;
    oddCount: number;
    evenCount: number;
    lowCount: number;
    highCount: number;
    decadeCount: number;
    sum: number;
    hotCount: number;
    warmCount: number;
    coldCount: number;
    theoreticalNotes: string[];
  };
  backtestResult: BaoBacktestResult;
}

export type SteppedTierLevel = "TIER_1_CAPITAL_GUARD" | "TIER_2_MID_PRIZE_BRIDGE" | "TIER_3_JACKPOT_STRIKE";

export interface ConvergenceAnchorNode {
  number: number;
  convergenceScore: number; // 0 - 100
  freq15: number;
  freq30: number;
  drawsAgo: number;
  avgCycleGap?: number; // Chu kỳ rơi trung bình thực tế (kỳ)
  transitionProbPercent?: number; // Xác suất chuyển tiếp thực nghiệm P(n nổ kỳ tới | Kỳ vừa sổ)
  isRepeatCandidate: boolean;
  isNeighborCandidate: boolean;
  topCompanionNumbers: number[];
  reasonTag: string;
}

export interface TicketPrediction {
  id: number;
  strategy: PredictStrategyType;
  strategyLabel?: string;
  numbers: number[];
  specialNumber?: number | number[]; // Power 6/55 has a 7th bonus number / Lotto 5/35 has 1-12
  qualityScore?: number;
  grade?: string;
  sum?: number;
  oddEven?: string;
  highLow?: string;
  thermalProfile?: {
    hotCount: number;
    warmCount: number;
    coldCount: number;
  };
  repeatFromPrevious?: {
    count: number;
    numbers: number[];
  };
  neighborFromPrevious?: {
    count: number;
    numbers: number[];
  };
  decadeSpread?: number;
  tacticalNotes?: string[];
  tacticalRole?: {
    code: "HARMONIC_CORE" | "KINETIC_MOMENTUM" | "ASYMMETRIC_SKEW" | "SATELLITE_HEDGE" | "DENSE_CLUSTER";
    name: string;
    description: string;
    badgeColor: string;
    icon: string;
    targetPhenomenon: string;
  };
  targetRegime?: {
    code: string;
    name: string;
    shortName: string;
    badgeColor: string;
    probability: number;
  };
  // Stepped Multi-Tier Prize Engine (Chiến thuật Bậc Thang Đa Tầng)
  steppedTier?: {
    level: SteppedTierLevel;
    tierIndex: 1 | 2 | 3;
    name: string;
    targetPrizes: string;
    embeddedAnchors: number[];
    expectedHitFloor: string;
  };
}

export interface BarbellPortfolioMetrics {
  totalDistinctNumbers: number;
  coveragePercent: number;
  dispersionEntropy: number;
  satelliteHedgeCount: number;
  asymmetricCount: number;
  coreHarmonicCount: number;
  momentumCount: number;
  denseClusterCount: number;
  resilienceScore: number;
  distinctNumbersList: number[];
  defenseReport: string[];
  // Stepped Multi-Tier Portfolio Summary
  activeAnchors?: number[];
  anchorSpecial?: number;
  topConvergenceAnchors?: ConvergenceAnchorNode[];
  historicalPortfolioBacktest?: {
    drawsTested: number;
    drawsWithAnyPrize: number;
    winRatePercent: number;
    tier1CapitalHits: number; // Giải Khuyến khích / Giải Ba
    tier2MidPrizeHits: number; // Giải Nhì / Giải Nhất
    tier3JackpotHits: number; // Giải Đặc Biệt / Jackpot
    bestDrawMatch: {
      drawId: string;
      date: string;
      matchedCount: number;
      matchedSpecial: boolean;
    } | null;
  };
}

export type JackpotHunterMode = "binary_10channel" | "ai_ensemble" | "momentum_flow" | "clique_pairs" | "smart_wheeling";

export interface JackpotTicketCandidate {
  id: string;
  numbers: number[];
  specialNumber?: number | number[];
  qualityScore: number;
  proximityPercent: number; // 0 - 100%
  strategyLabel: string;
  tacticalRationale: string[];
  sum: number;
  oddEven: string;
  highLow: string;
  decadeCoverage: number;
  cycleResonanceScore: number;
  eliminatedTrashRisk: boolean;
  binaryScore?: number;
  binaryBitString?: string;
  binaryBitmask?: number;
  binaryCriteria?: BinaryTicketCriterion[];
  matchedHistoryPreview?: {
    jackpotSimilarDraws: number;
    topPastMatchCount: number;
  };
}

export interface CoveringWheelTicket {
  id: number;
  numbers: number[];
  specialNumber?: number | number[];
  sum: number;
  oddEven: string;
  highLow: string;
  qualityScore: number;
}

export interface BaoCoveringWheelResult {
  product: ProductType;
  baoType: BaoType;
  seedNumbers: number[];
  specialNumber?: number | number[];
  fullWheelTicketsCount: number;
  fullWheelCostVND: number;
  abbreviatedTicketsCount: number;
  abbreviatedCostVND: number;
  savingsVND: number;
  savingsPercent: number;
  guarantee: {
    tier: string;
    description: string;
    pairCoveragePercent: number;
    pairsCovered: number;
    totalPairs: number;
    tripletCoveragePercent: number;
    tripletsCovered: number;
    totalTriplets: number;
  };
  tickets: CoveringWheelTicket[];
  backtestResult: BaoBacktestResult;
}

export interface JackpotHunterResponse {
  mode: JackpotHunterMode;
  product: ProductType;
  generatedTime: string;
  poolSizeAnalyzed: number;
  eliminatedTrashCombinationsCount: number;
  candidates: JackpotTicketCandidate[];
  seedPool?: number[];
  wheelingGuarantee?: string;
  wheelingMetrics?: {
    pairCoveragePercent: number;
    pairsCovered: number;
    totalPairs: number;
    tripletCoveragePercent: number;
    tripletsCovered: number;
    totalTriplets: number;
    fullBaoCostVND: number;
    wheelCostVND: number;
    savingsPercent: number;
  };
  jackpotHistoricalProfile: {
    avgSum: number;
    optimalSumRange: [number, number];
    dominantOddEven: string;
    dominantDecadeCount: number;
    avgConsecutiveRate: number;
  };
}

export interface SyncProductStatus {
  product: string;
  productName: string;
  totalDraws: number;
  latestDraw: {
    id: string;
    date: string;
    period?: string;
    result: number[];
    process_time?: string;
  } | null;
  lastSyncedAt: string;
  nextDrawTime: string;
  nextDrawCountdown: string;
  scheduleRule: string;
  isUpToDate: boolean;
  nextPeriodId?: string;
}

export interface SyncEngineStatus {
  lastChecked: string;
  vietnamTime: string;
  products: Record<string, SyncProductStatus>;
}

export interface Bingo18DrawDetail {
  id: string;
  date: string;
  period: string;
  result: [number, number, number];
  sum: number;
  bigSmall: "Nho" | "Hoa" | "Lon";
  oddEven: "Chan" | "Le";
  matchingType: "none" | "double" | "triple";
  matchedPair?: number;
  matchedTriple?: number;
}

export interface Bingo18BallStat {
  number: number;
  totalCount: number;
  percentage: number;
  singleCount: number;
  doubleCount: number;
  tripleCount: number;
  drawsAgo: number;
  hotCold: "hot" | "warm" | "cold";
}

export interface Bingo18SumStat {
  sum: number;
  count: number;
  percentage: number;
  theoreticalProb: number;
  payoutMultiplier: number;
  payoutVND: number;
  expectedValue: number;
  drawsAgo: number;
}

export interface Bingo18Stats {
  totalDraws: number;
  latestDraw: Bingo18DrawDetail | null;
  ballStats: Bingo18BallStat[];
  sumStats: Bingo18SumStat[];
  bigSmallStats: {
    small: { count: number; percentage: number; theoreticalProb: number };
    draw: { count: number; percentage: number; theoreticalProb: number };
    big: { count: number; percentage: number; theoreticalProb: number };
    currentStreak: { type: "Nho" | "Hoa" | "Lon"; count: number };
    maxStreak: { small: number; draw: number; big: number };
  };
  oddEvenStats: {
    even: { count: number; percentage: number; theoreticalProb: number };
    odd: { count: number; percentage: number; theoreticalProb: number };
    currentStreak: { type: "Chan" | "Le"; count: number };
    maxStreak: { even: number; odd: number };
  };
  matchingStats: {
    none: { count: number; percentage: number; theoreticalProb: number };
    double: { count: number; percentage: number; theoreticalProb: number };
    triple: { count: number; percentage: number; theoreticalProb: number };
    doubleDetails: { pair: number; count: number; drawsAgo: number }[];
    tripleDetails: { triple: number; count: number; drawsAgo: number }[];
  };
  recentRoadMap: Bingo18DrawDetail[];
}

export interface Bingo18BetRecommendation {
  id: string;
  category: "big_small" | "even_odd" | "single_num" | "double_num" | "triple" | "sum";
  title: string;
  choice: string;
  payoutMultiplier: number;
  theoreticalWinRate: number;
  actualRecentWinRate: number;
  confidenceScore: number; // 0..100
  edge: number; // EV %
  reason: string;
  status: "high_conviction" | "trend_following" | "contrarian_reversal" | "value_bet";
}

export interface Bingo18BacktestRequest {
  betCategory: "big_small" | "even_odd" | "single_num" | "double_num" | "triple_specific" | "triple_any" | "sum";
  betValue: string | number;
  betAmountPerDraw: number;
  strategy: "flat" | "martingale" | "fibonacci";
  drawCount: number;
}

export interface Bingo18BacktestResult {
  totalDraws: number;
  totalCost: number;
  totalWon: number;
  profitVND: number;
  roiPercent: number;
  winCount: number;
  lossCount: number;
  winRatePercent: number;
  maxWinStreak: number;
  maxLossStreak: number;
  chartData: { drawId: string; period: string; balance: number; won: boolean; payout: number; cost: number }[];
}

export interface BinaryChannel {
  channelId: number; // 1 to 10
  bitIndex: number; // 0 to 9
  weight: number; // 2^bitIndex (1, 2, 4, ..., 512)
  name: string;
  description: string;
  testedObjectsCount: number; // e.g. 500
  lotteryDimension: string;
  lotteryCriteria: string;
}

export interface BinaryTicketCriterion {
  channelId: number;
  channelName: string;
  passed: boolean;
  actualValue: string;
  targetRange: string;
}

export interface BinaryLotteryTicket {
  ticketId: string;
  numbers: number[];
  special?: number;
  bitmask: number; // 0 to 1023
  bitString: string; // "1111101000"
  score: number; // 0 to 10
  criteria: BinaryTicketCriterion[];
  sum: number;
  oddEvenRatio: string;
  highLowRatio: string;
}

export interface DataIntegrityAudit {
  product: ProductType;
  productName: string;
  totalDraws: number;
  verifiedRealDraws: number;
  corruptedDraws: number;
  duplicateBallsCount: number;
  outOfRangeCount: number;
  chronologyErrorsCount: number;
  is100PercentReal: boolean;
  latestDraw: Draw | null;
  sampleVerifiedDraws: Draw[];
  auditTimestamp: string;
}

export type DrawArchetypeCode = 
  | "BALANCED_GAUSSIAN" 
  | "EXTREME_LOW" 
  | "EXTREME_HIGH" 
  | "CONSECUTIVE_CLUSTER" 
  | "WIDE_DISPERSAL" 
  | "PARITY_SKEW";

export interface DrawArchetypeInfo {
  code: DrawArchetypeCode;
  name: string;
  shortName: string;
  badgeColor: string;
  description: string;
  criteria: string;
  count: number;
  percentage: number;
  avgSum: number;
  typicalDistribution: string;
  avgStreak?: number; // Độ kéo dài liên tục trung bình (kỳ)
  maxStreak?: number; // Kỷ lục kéo dài liên tục (kỳ)
  avgRecurrenceGap?: number; // Chu kỳ lặp lại trung bình (kỳ)
  exampleDraw: {
    id: string;
    date: string;
    numbers: number[];
    sum: number;
  };
}

export interface MarkovTransitionItem {
  toArchetype: DrawArchetypeCode;
  toName: string;
  count: number;
  probability: number;
}

export interface MarkovTransitionRow {
  fromArchetype: DrawArchetypeCode;
  fromName: string;
  totalOccurrences: number;
  transitions: MarkovTransitionItem[];
}

export interface LatestDrawClassification {
  id: string;
  date: string;
  numbers: number[];
  specialBall?: number;
  archetype: DrawArchetypeCode;
  archetypeName: string;
  sum: number;
  lowCount: number;
  highCount: number;
  oddCount: number;
  evenCount: number;
  span: number;
  maxStreak: number;
  consecutivePairs: number;
  decadeCount: number;
  detailedDiagnosis: string;
}

export interface RegimeTargetConstraints {
  sumRange: [number, number];
  lowHighRatio: string;
  oddEvenRatio: string;
  minDecades: number;
  maxConsecutives: number;
  keyFocusZones: string;
}

export interface UpcomingRegimeForecast {
  currentRegime: DrawArchetypeCode;
  currentRegimeName: string;
  upcomingDrawId?: string;
  dominantForecast: {
    code: DrawArchetypeCode;
    name: string;
    probability: number;
    reboundProbability: number;
    rationale: string;
    targetConstraints: RegimeTargetConstraints;
  };
  secondaryForecast: {
    code: DrawArchetypeCode;
    name: string;
    probability: number;
    rationale: string;
  };
  allRegimeProbabilities: {
    code: DrawArchetypeCode;
    name: string;
    probability: number;
    historicalOccurrences: number;
  }[];
  actionableAdvice: string[];
}

export interface MomentumLeadingIndicator {
  id: string;
  name: string;
  status: "ACTIVE" | "WATCH" | "NORMAL";
  signalStrength: number; // 0 - 100%
  liftRatio: number; // e.g. 1.71x
  leadTrigger: string;
  historicalBasis: string;
  forecastedEffect: string;
  recommendedAction: string;
}

export interface ShortTermMomentumRun {
  type: "HIGH_SKEW_RUN" | "LOW_SKEW_RUN" | "PENDULUM_REBOUND" | "CLUSTER_STICKY" | "DRIFT_WAVE";
  typeName: string;
  isActive: boolean;
  currentStreak: number;
  historicalFrequency: string;
  description: string;
  nextDrawExpectation: string;
}

export interface SpringCompressionMetrics {
  isCompressed: boolean;
  compressionScore: number; // 0 - 100
  historicalAverageReboundDelta: number; // +54.2 points
  probabilitySumAboveExpectation: number; // 55.1%
  probabilityAtLeast3HighBalls: number; // 69.7%
  probabilityHighSkewSurge: number; // 27.9%
  probabilityLowRepeatTrap: number; // 11.1%
  recommendedAnchorBalls: number[];
  recommendedReboundZones: string;
}

export interface EmpiricalPercentileMetrics {
  p1: number;
  p5: number;
  p10: number;
  p50: number;
  p90: number;
  p95: number;
  p99: number;
  lowExtremeBounceDelta: number;
  lowExtremeBounceProb: number;
  highExtremePlungeDelta: number;
  highExtremePlungeProb: number;
}

export interface KineticMomentumAnalysis {
  activeMomentumRuns: ShortTermMomentumRun[];
  leadingIndicators: MomentumLeadingIndicator[];
  springCompression: SpringCompressionMetrics;
  clusterStickyProbability: number;
  meanReversionForce: number;
  summaryTacticalAlert: string;
}

export interface ArchetypeRegimeAnalysisResponse {
  product: ProductType;
  productName: string;
  totalHistoricalDraws: number;
  archetypes: DrawArchetypeInfo[];
  transitionMatrix: MarkovTransitionRow[];
  latestDraw: LatestDrawClassification;
  upcomingDrawId?: string;
  forecast: UpcomingRegimeForecast;
  momentumAnalysis?: KineticMomentumAnalysis;
  extremePercentiles?: EmpiricalPercentileMetrics;
}

// ==========================================
// TRADITIONAL LOTTERY (VÉ SỐ TRUYỀN THỐNG / XSKT)
// ==========================================

export type TraditionalRegion = "xsmb" | "xsmn" | "xsmt";

export type TraditionalArchetypeCode = 
  | "BALANCED_GAUSSIAN"
  | "ASYMMETRIC_LOW_SKEW"
  | "ASYMMETRIC_HIGH_SKEW"
  | "STICKY_FALLING_DE"
  | "TWIN_DRIFT"
  | "SILENT_HEAD_TAIL_REBOUND";

export interface TraditionalArchetypeInfo {
  code: TraditionalArchetypeCode;
  name: string;
  shortName: string;
  badgeColor: string;
  description: string;
  criteria: string;
  count: number;
  percentage: number;
  avgSum: number;
  avgStreak: number; // Run length trung bình (kỳ liên tục)
  maxStreak: number; // Kỷ lục streak liên tiếp
  avgRecurrenceGap: number; // Chu kỳ lặp lại trung bình (kỳ)
  lastAppearanceDate: string;
  currentGap: number; // Số kỳ cách lần xuất hiện gần nhất
}

export interface TraditionalEmpiricalPercentiles {
  p1: number;
  p5: number;
  p10: number;
  p50: number;
  p90: number;
  p95: number;
  p99: number;
  lowExtremeBounceDelta: number; // Biên độ bật tăng khi <= P5
  lowExtremeBounceProb: number; // Xác suất nảy ngược khi <= P5
  highExtremePlungeDelta: number; // Biên độ sụt giảm khi >= P95
  highExtremePlungeProb: number; // Xác suất sụt giảm khi >= P95
}

export interface TraditionalEarlyWarningIndicator {
  id: string;
  name: string;
  signalType: "bullish_bounce" | "bearish_plunge" | "cluster_explosion" | "streak_exhaustion" | "gan_breakout";
  severity: "low" | "medium" | "high" | "critical";
  isActive: boolean;
  metricValue: string;
  threshold: string;
  historicalSuccessRate: number;
  liftRatio: number;
  description: string;
  tacticalAdvice: string;
}

export interface TraditionalMultiHorizonAnalysis {
  microMomentum: {
    runLength: number;
    dominantHead: number;
    dominantTail: number;
    silentHeads: number[];
    silentTails: number[];
    fallingLottoCandidates: number[];
  };
  shortTermHorizon: {
    dominantSums: number[];
    hotTouches: number[];
    streakType: string;
    streakLength: number;
  };
  mediumTermHorizon: {
    criticalGanPairs: number[];
    springCompressionIndex: number;
  };
  macroGaussianHorizon: {
    meanSum: number;
    stdDevSum: number;
    gaussianInCoreRate: number;
  };
}

export interface TraditionalDraw {
  id: string;
  date: string;
  region: TraditionalRegion;
  province: string;
  specialPrize: string; // 5 or 6 digits
  firstPrize: string;
  prizes: {
    db: string[];
    g1: string[];
    g2: string[];
    g3: string[];
    g4: string[];
    g5: string[];
    g6: string[];
    g7: string[];
    g8?: string[];
  };
  twoDigitPrizes: number[]; // All 2-digit numbers (00-99)
  specialTwoDigits: number; // 2 digits of special prize (Đề)
  sumOfDigits: number;
  archetype?: TraditionalArchetypeCode;
}

export interface TraditionalHeadTailStat {
  digit: number; // 0 - 9
  headCount: number;
  tailCount: number;
  headPairs: number[]; // Numbers starting with this digit
  tailPairs: number[]; // Numbers ending with this digit
  isHeadSilent: boolean; // Câm đầu
  isTailSilent: boolean; // Câm đuôi
}

export interface TraditionalPascalBridge {
  specialPrize: string;
  firstPrize: string;
  triangleSteps: string[];
  bridgeDigits: [number, number];
  bachThu: string;
  songThu: [string, string];
  confidenceRate: number;
}

export interface TraditionalGanStat {
  number: number;
  numberStr: string; // "00" - "99"
  currentGan: number;
  maxGan: number;
  lastAppearanceDate: string;
  isOverdueLimit: boolean;
  heatScore: number; // 0 - 100
}

export interface TraditionalTicketPrediction {
  ticketNumber: string; // "749216" (6 digits) or "84920" (5 digits)
  region: TraditionalRegion;
  province: string;
  sumOfDigits: number;
  oddEvenRatio: string;
  tacticalRole: {
    code: string;
    name: string;
    description: string;
    badgeColor: string;
    icon: string;
  };
  twoDigitsTail: string; // 2 số cuối (lô tô / đuôi đặc biệt)
  threeDigitsTail: string; // 3 càng
  fourDigitsTail?: string; // 4 số cuối (Giải Tư / Giải Năm)
  headTouch: number;
  tailTouch: number;
  qualityScore: number;
  rationales: string[];
  steppedTier?: {
    tierIndex: 1 | 2 | 3;
    tierName: string;
    lowTierTarget: string; // Giải 8 / Giải 7 (2 số cuối)
    midTierTarget: string; // Giải 6 / Giải 5 (3-4 càng)
    topTierTarget: string; // Giải Đặc Biệt 2 Tỷ + Phụ ĐB 50Tr
  };
}

export interface TraditionalPrizeMatch {
  prizeName: string;
  prizeValueVND: number;
  matchingDigits: string;
  ruleExplanation: string;
}

export interface TraditionalCheckerResult {
  ticketNumber: string;
  drawId: string;
  drawDate: string;
  province: string;
  region: TraditionalRegion;
  specialPrize: string;
  matches: TraditionalPrizeMatch[];
  totalWonVND: number;
  isSpecialWon: boolean;
  isConsolationWon: boolean;
}

export interface TraditionalDashboardResponse {
  region: TraditionalRegion;
  province: string;
  latestDraw: TraditionalDraw;
  recentDraws: TraditionalDraw[];
  totalDraws: number;
  headTailMatrix: TraditionalHeadTailStat[];
  topHotNumbers: { number: number; count: number; percentage: number }[];
  topGanNumbers: TraditionalGanStat[];
  pascalBridge: TraditionalPascalBridge;
  touchFrequencies: { digit: number; count: number; ganCount: number }[];
  sumFrequencies: { sum: number; count: number }[];
  predictedTickets: TraditionalTicketPrediction[];

  // Xu hướng & Phân tích Đa Tầng Thời Gian mới mở rộng
  archetypes: TraditionalArchetypeInfo[];
  activeRegime: TraditionalArchetypeCode;
  regimeSequence: { drawId: string; date: string; code: TraditionalArchetypeCode; sum: number }[];
  empiricalPercentiles: TraditionalEmpiricalPercentiles;
  earlyWarningIndicators: TraditionalEarlyWarningIndicator[];
  multiHorizon: TraditionalMultiHorizonAnalysis;
  markovMatrix: Record<TraditionalArchetypeCode, Record<TraditionalArchetypeCode, number>>;
  syncStatus: {
    lastSynced: string;
    latestDates: Record<TraditionalRegion, string>;
    totalDraws: number;
    isLive: boolean;
  };
}


