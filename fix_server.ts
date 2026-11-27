import fs from 'fs';
let content = fs.readFileSync('server.ts', 'utf8');

// 1. Update API route to parse specialBaoType
content = content.replace(
  /const \{ baoType, specialNumber \} = req\.body;/,
  'const { baoType, specialNumber, specialBaoType } = req.body;'
);

content = content.replace(
  /const result = generateOptimizedBaoNumbers\(dataset, product, baoType \|\| "bao7", specialNumber\);/,
  'const result = generateOptimizedBaoNumbers(dataset, product, baoType || "bao7", specialNumber, specialBaoType);'
);

// 2. Update generateOptimizedBaoNumbers signature
content = content.replace(
  /function generateOptimizedBaoNumbers\(\s*dataset: Draw\[\],\s*product: string,\s*baoType: string,\s*specialNumber\?: number\s*\) \{/,
  'function generateOptimizedBaoNumbers(dataset: Draw[], product: string, baoType: string, specialNumber?: number, specialBaoType?: string) {'
);

// 3. Update the special logic inside the function to generate an array of special numbers if specialBaoType is provided (e.g. "2", "3")
content = content.replace(
  /let bestSn = specialNumber;[\s\S]*?const sn = is535 \? bestSn : undefined;/,
  `
  let bestSn: any = specialNumber;
  if (is535) {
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
      const specialCandidates = Array.from({length: 12}, (_, i) => i+1)
          .sort((a, b) => {
              const scoreA = specialFreqMap[a] * 2 + Math.min(specialLastSeen[a], 20);
              const scoreB = specialFreqMap[b] * 2 + Math.min(specialLastSeen[b], 20);
              return scoreB - scoreA;
          });
          
      if (specialBaoType && specialBaoType !== "auto") {
          const count = parseInt(specialBaoType);
          bestSn = specialCandidates.slice(0, count);
          if (bestBreakdown) {
              bestBreakdown.theoreticalNotes.push(\`[Tối Ưu 5/35] Bao Đặc Biệt: Đã khóa \${count} quả bóng đặc biệt có động lượng cao nhất.\`);
          }
      } else {
          bestSn = specialCandidates[0];
          if (bestBreakdown) {
              bestBreakdown.theoreticalNotes.push(\`[Tối Ưu 5/35] Bóng Đặc Biệt: Đã khóa 1 mục tiêu Bóng số \${bestSn} có động lượng rơi cao nhất.\`);
          }
      }
  }
  const sn = is535 ? bestSn : undefined;
  `
);

// 4. Update the logic inside backtestBaoTicket to handle specialNumber being an array
content = content.replace(
  /matchedSpecial = \(specialNumber === specialDrawn\);/,
  'matchedSpecial = Array.isArray(specialNumber) ? specialNumber.includes(specialDrawn) : (specialNumber === specialDrawn);'
);

// Also need to multiply costs if multiple special balls are played for 5/35
// If we bao main balls AND bao special balls, total tickets = subTickets * specialCount
content = content.replace(
  /const costPerDraw = subTickets \* ticketCost;/,
  `
  let totalSpecialCombos = 1;
  if (is535 && Array.isArray(specialNumber)) {
     totalSpecialCombos = specialNumber.length;
  }
  subTickets = subTickets * totalSpecialCombos;
  const costPerDraw = subTickets * ticketCost;
  `
);

fs.writeFileSync('server.ts', content);
