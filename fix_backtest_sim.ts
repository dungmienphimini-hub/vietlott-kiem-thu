import fs from 'fs';
let content = fs.readFileSync('src/components/BacktestSimView.tsx', 'utf8');

// 1. Fix initialization of selectedNumbers
content = content.replace(
  /initialNumbers\.length === selectCount \? initialNumbers\.filter\(n => n <= maxNum\)\.slice\(0, selectCount\) : \[\]/,
  'initialNumbers.filter(n => n <= maxNum)'
);

// 2. Fix toggleNumber
content = content.replace(
  /if \(selectedNumbers\.length < selectCount\) \{/,
  'if (selectedNumbers.length < 18) {'
);
content = content.replace(
  /\} else \{\s*onToast\("Chỉ chọn tối đa "\s*\+\s*selectCount\s*\+\s*" số\."\);\s*\}/,
  '} else { onToast("Chỉ chọn tối đa 18 số (Bao 18)."); }'
);

// 3. Update runBacktest
content = content.replace(
  /const res = await fetch\(`\/api\/backtest\/\$\{product\}`\, \{[\s\S]*?body: JSON\.stringify\(\{[\s\S]*?numbers: nums,[\s\S]*?specialNumber: is535 \? spec : undefined[\s\S]*?\}\)\s*\}\);/,
  `const isBao = nums.length > selectCount;
      const url = isBao ? \`/api/bao-backtest/\${product}\` : \`/api/backtest/\${product}\`;
      const body = isBao ? {
        baoType: "bao" + nums.length,
        numbers: nums,
        specialNumber: is535 ? spec : undefined
      } : {
        numbers: nums,
        specialNumber: is535 ? spec : undefined
      };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });`
);

// 4. Update UI to render hits from both formats
content = content.replace(/\{backtestResult\.jackpotHits\}/g, '{backtestResult.jackpotHits ?? backtestResult.hitsSummary?.jackpot1Count ?? 0}');
content = content.replace(/\{backtestResult\.jackpot2Hits\}/g, '{backtestResult.jackpot2Hits ?? backtestResult.hitsSummary?.jackpot2Count ?? 0}');
content = content.replace(/\{backtestResult\.firstPrizeHits\}/g, '{backtestResult.firstPrizeHits ?? backtestResult.hitsSummary?.prize1Count ?? 0}');
content = content.replace(/\{backtestResult\.secondPrizeHits\}/g, '{backtestResult.secondPrizeHits ?? backtestResult.hitsSummary?.prize2Count ?? 0}');
content = content.replace(/\{backtestResult\.thirdPrizeHits\}/g, '{backtestResult.thirdPrizeHits ?? backtestResult.hitsSummary?.prize3Count ?? 0}');
content = content.replace(/\{backtestResult\.totalDraws\}/g, '{backtestResult.totalDraws ?? backtestResult.totalDrawsTested ?? 0}');

// 5. Update Prize label in matches log (Bao format has no 'prize' string, we must generate it)
content = content.replace(/\{m\.prize\}/g, `{m.prize || (m.totalWonInDrawVND ? "+" + formatVND(m.totalWonInDrawVND) : "Trúng Giải")}`);

fs.writeFileSync('src/components/BacktestSimView.tsx', content);
