import fs from 'fs';
let content = fs.readFileSync('server.ts', 'utf8');

// We need to inject the logic for specialNumber optimization right before:
// const sn = is535 ? (specialNumber || Math.floor(Math.random() * 12) + 1) : undefined;
// const backtestRes = backtestBaoTicket(dataset, product, baoType, bestCandidate, sn);

const newSpecialLogic = `
  let bestSn = specialNumber;
  if (is535 && (!bestSn || bestSn === 0 || (bestSn as any) === "auto")) {
      const specialFreqMap: Record<number, number> = {};
      const specialLastSeen: Record<number, number> = {};
      for(let i=1; i<=12; i++) { specialFreqMap[i] = 0; specialLastSeen[i] = 999; }
      dataset.slice(0, 100).forEach((d, idx) => {
          const spec = d.result[5];
          if (spec) {
              specialFreqMap[spec]++;
              if (specialLastSeen[spec] === 999) specialLastSeen[spec] = idx;
          }
      });
      // Score = (Frequency in 100 draws * 2) + (Days since last seen)
      // This balances hot balls with a slight overdue tension (momentum).
      const specialCandidates = Array.from({length: 12}, (_, i) => i+1)
          .sort((a, b) => {
              const scoreA = specialFreqMap[a] * 2 + Math.min(specialLastSeen[a], 20);
              const scoreB = specialFreqMap[b] * 2 + Math.min(specialLastSeen[b], 20);
              return scoreB - scoreA;
          });
      bestSn = specialCandidates[0];
      if (bestBreakdown) {
          bestBreakdown.theoreticalNotes.push(\`[Tối Ưu 5/35] Bóng Đặc Biệt: Phân tích động lượng 100 kỳ, AI khóa cứng mục tiêu Bóng số \${bestSn} (Động lượng rơi cao nhất).\`);
      }
  }
  const sn = is535 ? bestSn : undefined;
`;

content = content.replace(
  /const sn = is535 \? \(specialNumber \|\| Math\.floor\(Math\.random\(\) \* 12\) \+ 1\) : undefined;/,
  newSpecialLogic
);

fs.writeFileSync('server.ts', content);
