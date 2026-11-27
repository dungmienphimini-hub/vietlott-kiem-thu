import fs from 'fs';
let content = fs.readFileSync('src/components/BacktestSimView.tsx', 'utf8');

// Convert runBacktest to a standard function declaration and move it UP
content = content.replace(
  /const runBacktest = async \(nums = selectedNumbers, spec = selectedSpecial\) => \{/,
  'async function runBacktest(nums = selectedNumbers, spec = selectedSpecial) {'
);

// To ensure it's not a TDZ issue, let's just make sure it's function
// Wait, I can just leave it as it was replaced above.

// Let's add a visual debug to the UI so if they say "không có kết quả gì", they might see this debug text.
const debugRender = `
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
`;

content = content.replace(
  /\{backtestError && \([\s\S]*?<\/p>\s*\)\}\s*\{\/\* Results Dashboard \*\/\}\s*\{backtestResult && \(/,
  debugRender
);

fs.writeFileSync('src/components/BacktestSimView.tsx', content);
