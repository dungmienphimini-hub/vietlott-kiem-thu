import fs from 'fs';
let content = fs.readFileSync('src/components/BacktestSimView.tsx', 'utf8');

// 1. Fix runBacktest parameter check (it was previously checking nums.length !== selectCount, which blocked Bao)
content = content.replace(
  /if \(nums\.length !== selectCount\) \{\s*setBacktestError\(`Vui lòng chọn đủ \$\{selectCount\} quả bóng chính\.`\);\s*return;\s*\}/,
  'if (nums.length < selectCount) { setBacktestError(`Vui lòng chọn đủ tối thiểu \${selectCount} quả bóng.`); return; }'
);

// 2. Fix the button disabled state which still checked selectedNumbers.length !== selectCount
content = content.replace(
  /disabled=\{selectedNumbers\.length !== selectCount \|\| isBacktesting\}/g,
  'disabled={selectedNumbers.length < selectCount || isBacktesting}'
);

fs.writeFileSync('src/components/BacktestSimView.tsx', content);
