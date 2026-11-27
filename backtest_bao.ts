import fs from 'fs';

const draws = fs.readFileSync('data/power645.jsonl', 'utf8')
  .trim().split('\n').map(l => JSON.parse(l))
  .sort((a, b) => b.date.localeCompare(a.date));

const testCount = 1000;
const maxNum = 45;

let jackpotHits = 0; // 6/6 in a Bao 15
let firstHits = 0;   // 5/6 in a Bao 15
let secondHits = 0;  // 4/6 in a Bao 15
let thirdHits = 0;   // 3/6 in a Bao 15
let totalDrawsTested = 0;

console.log("Simulating 3 Bao-15 Tickets per draw (45,045 combinations/draw) for 1000 draws...");

for (let i = testCount - 1; i >= 0; i--) {
  const currentDraw = draws[i];
  if (!currentDraw) continue;
  const history = draws.slice(i + 1);
  if (history.length < 50) continue;
  
  // 1. Hot Frequencies (Last 50)
  const freqs = new Array(maxNum + 1).fill(0);
  const lastDraws = history.slice(0, 50);
  lastDraws.forEach(d => {
    d.result.slice(0, 6).forEach((n:number) => freqs[n]++);
  });
  const sortedFreqs = Array.from({length: maxNum}, (_, i) => ({n: i+1, c: freqs[i+1]})).sort((a,b)=>b.c - a.c);
  
  // Ticket 1: Hot & Trend (Top 15 most frequent)
  const t1 = sortedFreqs.slice(0, 15).map(x => x.n);
  
  // 2. Overdue (Gan)
  const lastSeen = new Array(maxNum + 1).fill(999);
  for(let j=0; j<history.length; j++) {
     const res = history[j].result.slice(0,6);
     for(let r of res) {
        if(lastSeen[r] === 999) lastSeen[r] = j;
     }
  }
  const sortedGan = Array.from({length: maxNum}, (_, i) => ({n: i+1, ago: lastSeen[i+1]})).sort((a,b)=>b.ago - a.ago);
  
  // Ticket 2: Outlier / Cold (Top 10 Gan + 5 random for chaos)
  const t2 = new Set<number>(sortedGan.slice(0, 10).map(x => x.n));
  while(t2.size < 15) t2.add(Math.floor(Math.random()*maxNum)+1);
  const t2Arr = Array.from(t2);

  // 3. Gershgorin Harmonic (Core + Resonance)
  const pairCounts: Record<string, number> = {};
  lastDraws.forEach(d => {
    const nums = d.result.slice(0, 6);
    for(let a=0; a<nums.length; a++){
      for(let b=a+1; b<nums.length; b++){
        pairCounts[`${nums[a]}-${nums[b]}`] = (pairCounts[`${nums[a]}-${nums[b]}`] || 0) + 1;
        pairCounts[`${nums[b]}-${nums[a]}`] = (pairCounts[`${nums[b]}-${nums[a]}`] || 0) + 1;
      }
    }
  });

  // Calculate "Centers" and "Radii" for simplified Gershgorin
  const gersh = [];
  for(let n=1; n<=maxNum; n++) {
     const center = freqs[n];
     let pairs = [];
     for(let t=1; t<=maxNum; t++) {
        if(t !== n) pairs.push({t, c: pairCounts[`${n}-${t}`]||0});
     }
     pairs.sort((a,b)=>b.c - a.c);
     const radius = pairs.slice(0,5).reduce((a,b)=>a+b.c,0);
     gersh.push({n, center, radius, topPairs: pairs.slice(0,3).map(x=>x.t)});
  }
  gersh.sort((a,b) => b.center - a.center);
  const cores = gersh.slice(0, 5);
  gersh.sort((a,b) => (b.radius/(b.center||1)) - (a.radius/(a.center||1)));
  const resonances = gersh.slice(0, 5);

  const t3 = new Set<number>();
  cores.forEach(c => t3.add(c.n));
  resonances.forEach(r => {
     t3.add(r.n);
     r.topPairs.forEach((tp:number) => t3.add(tp));
  });
  while(t3.size < 15) t3.add(Math.floor(Math.random()*maxNum)+1);
  const t3Arr = Array.from(t3).slice(0,15);

  // Evaluate
  const target = currentDraw.result.slice(0,6);
  let bestMatch = 0;
  
  [t1, t2Arr, t3Arr].forEach(bao15 => {
     const matches = bao15.filter(n => target.includes(n)).length;
     if(matches > bestMatch) bestMatch = matches;
  });

  if (bestMatch === 6) jackpotHits++;
  else if (bestMatch === 5) firstHits++;
  else if (bestMatch === 4) secondHits++;
  else if (bestMatch === 3) thirdHits++;

  totalDrawsTested++;
}

console.log("----- BAO 15 BACKTEST RESULTS -----");
console.log(`Draws tested: ${totalDrawsTested}`);
console.log(`Tickets per draw: 3 x Bao 15`);
console.log("-----------------------------------");
console.log(`Jackpot (Catch all 6 in 15): ${jackpotHits}`);
console.log(`First Prize (Catch 5 in 15): ${firstHits}`);
console.log(`Second Prize (Catch 4 in 15): ${secondHits}`);
console.log(`Third Prize (Catch 3 in 15): ${thirdHits}`);
console.log("-----------------------------------");
