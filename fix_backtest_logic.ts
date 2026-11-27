import fs from 'fs';
let content = fs.readFileSync('src/components/BacktestSimView.tsx', 'utf8');

// 1. Fix useEffect condition
content = content.replace(
  /if \(initialNumbers\.length >= selectCount\) \{/,
  'if (initialNumbers.length >= selectCount - 1) {'
);

// 2. Fix setSelectedSpecial array logic
content = content.replace(
  /setSelectedSpecial\(initialSpecial && initialSpecial >= 1 && initialSpecial <= 12 \? initialSpecial : 1\);/,
  `if (Array.isArray(initialSpecial)) {
          setSelectedSpecial(initialSpecial);
        } else {
          setSelectedSpecial(initialSpecial && (initialSpecial as number) >= 1 && (initialSpecial as number) <= 12 ? initialSpecial : 1);
        }`
);

// 3. Fix runBacktest validation and isBao logic
content = content.replace(
  /if \(nums\.length < selectCount\) \{ setBacktestError\(`Vui lòng chọn đủ tối thiểu \$\{selectCount\} quả bóng\.`\); return; \}/,
  'if (nums.length < selectCount - 1) { setBacktestError(`Vui lòng chọn đủ tối thiểu ${selectCount - 1} quả bóng.`); return; }'
);

content = content.replace(
  /const isBao = nums\.length > selectCount;/,
  'const isBao = nums.length !== selectCount || (is535 && Array.isArray(spec));'
);

// 4. Fix button disabled state
content = content.replace(
  /disabled=\{selectedNumbers\.length < selectCount \|\| isBacktesting\}/,
  'disabled={selectedNumbers.length < selectCount - 1 || isBacktesting}'
);

fs.writeFileSync('src/components/BacktestSimView.tsx', content);
