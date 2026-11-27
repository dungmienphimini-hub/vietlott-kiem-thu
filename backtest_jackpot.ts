import fs from 'fs';

const testCount = 500;

function runProduct(name: string, file: string, maxNum: number, selectCount: number) {
  const draws = fs.readFileSync(file, 'utf8')
    .trim().split('\n').map(l => JSON.parse(l))
    .sort((a, b) => b.date.localeCompare(a.date));

  let totalDraws = 0;
  let jackpotAvgPercentile = 0;
  let top10PercentCount = 0;
  let top30PercentCount = 0;

  for (let i = testCount - 1; i >= 0; i--) {
    const currentDraw = draws[i];
    if (!currentDraw) continue;
    const history = draws.slice(i + 1);
    if (history.length < 50) continue;
    
    // Calculate stats
    const sums = history.map(d => d.result.slice(0,selectCount).reduce((a:number,b:number)=>a+b,0)).sort((a,b)=>a-b);
    const avgSum = sums.reduce((a,b)=>a+b,0) / sums.length;
    const p10 = sums[Math.floor(sums.length * 0.1)];
    const p90 = sums[Math.floor(sums.length * 0.9)];

    const pairCounts: Record<string, number> = {};
    history.slice(0, 100).forEach(d => {
      const nums = d.result.slice(0, selectCount);
      for(let a=0; a<nums.length; a++){
        for(let b=a+1; b<nums.length; b++){
          const k = `${nums[a]}-${nums[b]}`;
          const kr = `${nums[b]}-${nums[a]}`;
          pairCounts[k] = (pairCounts[k] || 0) + 1;
          pairCounts[kr] = (pairCounts[kr] || 0) + 1;
        }
      }
    });

    const scoreTicket = (arr: number[]) => {
      let score = 0;
      const sum = arr.reduce((a,b)=>a+b,0);
      
      // Gauss
      if (sum >= p10 && sum <= p90) score += 15;
      else score -= Math.abs(sum - avgSum) * 0.4;
      
      // Delta
      let maxD = 0;
      for(let k=1; k<selectCount; k++) {
        const d = arr[k] - arr[k-1];
        if (d > maxD) maxD = d;
      }
      if (maxD <= 15) score += 10;
      else score -= (maxD - 15) * 1.5;
      
      // Gershgorin
      let pairAff = 0;
      for(let k=0; k<selectCount; k++){
         for(let m=k+1; m<selectCount; m++){
            pairAff += (pairCounts[`${arr[k]}-${arr[m]}`] || 0);
         }
      }
      score += Math.min(pairAff / 5, 20);
      return score;
    };

    const target = [...currentDraw.result].slice(0, selectCount).sort((a,b)=>a-b);
    const targetScore = scoreTicket(target);

    // Generate 1000 random tickets
    let lowerScoring = 0;
    const totalRandom = 1000;
    for(let r=0; r<totalRandom; r++) {
       const t = new Set<number>();
       while(t.size < selectCount) t.add(Math.floor(Math.random() * maxNum) + 1);
       const arr = Array.from(t).sort((a,b)=>a-b);
       if (scoreTicket(arr) < targetScore) lowerScoring++;
    }

    const percentile = lowerScoring / totalRandom; // e.g. 0.90 means target scored better than 90%
    jackpotAvgPercentile += percentile;
    if (percentile >= 0.90) top10PercentCount++;
    if (percentile >= 0.70) top30PercentCount++;
    totalDraws++;
  }

  console.log(`--- ${name} ---`);
  console.log(`Analyzed: ${totalDraws} draws`);
  console.log(`Average Jackpot Score Percentile: ${(jackpotAvgPercentile / totalDraws * 100).toFixed(2)}%`);
  console.log(`Jackpots in Top 10% of scores: ${(top10PercentCount / totalDraws * 100).toFixed(2)}%`);
  console.log(`Jackpots in Top 30% of scores: ${(top30PercentCount / totalDraws * 100).toFixed(2)}%`);
}

runProduct("Mega 6/45", "data/power645.jsonl", 45, 6);
runProduct("Power 6/55", "data/power655.jsonl", 55, 6);
runProduct("Max 5/35", "data/lotto535.jsonl", 35, 5);
