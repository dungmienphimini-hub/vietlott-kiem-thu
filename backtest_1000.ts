import fs from 'fs';

// 1. Tải dữ liệu Mega 6/45
const draws = fs.readFileSync('data/power645.jsonl', 'utf8')
  .trim().split('\n').map(l => JSON.parse(l))
  .sort((a, b) => b.date.localeCompare(a.date)); // Mới nhất ở đầu (index 0)

const testCount = 1000;
const ticketsPerDraw = 10;
const attemptsPerTicket = 200; // Generate 200 variants, pick best
const maxNum = 45;

let jackpotHits = 0;
let firstHits = 0; // 5/6
let secondHits = 0; // 4/6
let thirdHits = 0; // 3/6
let totalTickets = 0;

console.log(`Starting backtest for ${testCount} draws...`);

for (let i = testCount - 1; i >= 0; i--) {
  const currentDraw = draws[i];
  const history = draws.slice(i + 1); // Dữ liệu trước kỳ quay này
  if (history.length < 50) continue; // Cần ít nhất 50 kỳ để tính toán
  
  // Tính trung bình tổng
  const sums = history.map(d => d.result.reduce((a:number,b:number)=>a+b,0)).sort((a,b)=>a-b);
  const avgSum = sums.reduce((a,b)=>a+b,0) / sums.length;
  const p10 = sums[Math.floor(sums.length * 0.1)];
  const p90 = sums[Math.floor(sums.length * 0.9)];

  // Tính ma trận tương sinh
  const pairCounts: Record<string, number> = {};
  const freqs = new Array(maxNum + 1).fill(0);
  history.slice(0, 100).forEach(d => { // Dùng 100 kỳ gần nhất cho Gershgorin
    const nums = d.result.slice(0, 6);
    nums.forEach((n:number) => freqs[n]++);
    for(let a=0; a<nums.length; a++){
      for(let b=a+1; b<nums.length; b++){
        const k = `${nums[a]}-${nums[b]}`;
        const kr = `${nums[b]}-${nums[a]}`;
        pairCounts[k] = (pairCounts[k] || 0) + 1;
        pairCounts[kr] = (pairCounts[kr] || 0) + 1;
      }
    }
  });

  const getTopPairs = (num: number) => {
    const pairs = [];
    for(let j=1; j<=maxNum; j++) {
      if(j !== num) {
        pairs.push({target: j, c: pairCounts[`${num}-${j}`] || 0});
      }
    }
    return pairs.sort((a,b)=>b.c - a.c).slice(0, 5).map(p=>p.target);
  }

  // Sinh vé
  const candidatePool = [];
  for(let att = 0; att < ticketsPerDraw * attemptsPerTicket; att++) {
    const ticket = new Set<number>();
    // Random walk
    let curr = Math.floor(Math.random() * maxNum) + 1;
    ticket.add(curr);
    
    while(ticket.size < 6) {
      if (Math.random() < 0.6) {
        const tops = getTopPairs(curr).filter(n => !ticket.has(n));
        if (tops.length > 0) {
          curr = tops[Math.floor(Math.random() * tops.length)];
          ticket.add(curr);
        } else {
           curr = Math.floor(Math.random() * maxNum) + 1;
           ticket.add(curr);
        }
      } else {
         curr = Math.floor(Math.random() * maxNum) + 1;
         ticket.add(curr);
      }
    }
    
    const arr = Array.from(ticket).sort((a,b)=>a-b);
    let score = 0;
    const sum = arr.reduce((a,b)=>a+b,0);
    
    // Gauss
    if (sum >= p10 && sum <= p90) score += 15;
    else score -= Math.abs(sum - avgSum) * 0.4;
    
    // Delta
    let maxD = 0;
    for(let k=1; k<6; k++) {
      const d = arr[k] - arr[k-1];
      if (d > maxD) maxD = d;
    }
    if (maxD <= 15) score += 10;
    else score -= (maxD - 15) * 1.5;
    
    candidatePool.push({arr, score});
  }
  
  // Lấy top vé
  candidatePool.sort((a,b) => b.score - a.score);
  const bestTickets = candidatePool.slice(0, ticketsPerDraw).map(t => t.arr);
  
  // So khớp kết quả
  const target = currentDraw.result;
  for(const t of bestTickets) {
    totalTickets++;
    const matchCount = t.filter((n:number) => target.includes(n)).length;
    if (matchCount === 6) jackpotHits++;
    else if (matchCount === 5) firstHits++;
    else if (matchCount === 4) secondHits++;
    else if (matchCount === 3) thirdHits++;
  }
}

console.log("----- BACKTEST RESULTS -----");
console.log(`Total Draws tested: ${testCount}`);
console.log(`Tickets generated per draw: ${ticketsPerDraw}`);
console.log(`Total Tickets checked: ${totalTickets}`);
console.log("----------------------------");
console.log(`Jackpot (6/6): ${jackpotHits}`);
console.log(`First Prize (5/6): ${firstHits}`);
console.log(`Second Prize (4/6): ${secondHits}`);
console.log(`Third Prize (3/6): ${thirdHits}`);
console.log("----------------------------");

// Random probability expected for 10000 tickets
// Jackpot: 1 / 8,145,060 -> ~0
// 5/6: 1 / 34,808 -> ~0.28
// 4/6: 1 / 733 -> ~13.6
// 3/6: 1 / 45 -> ~222

