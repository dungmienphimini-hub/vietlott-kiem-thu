import fs from 'fs';
let content = fs.readFileSync('server.ts', 'utf8');

// We need to fix the combinatorial math for 5/35 when multiple special balls are played.
// Let's replace the whole `else { // lotto535` block.

const oldBlock = /\} else \{ \/\/ lotto535[\s\S]*?const drawWon/;

const newBlock = `} else { // lotto535
      const specialDrawn = draw.result[5];
      matchedSpecial = Array.isArray(specialNumber) ? specialNumber.includes(specialDrawn) : (specialNumber === specialDrawn);
      const specialCount = Array.isArray(specialNumber) ? specialNumber.length : 1;
      
      if (baoType === "bao4") {
        // Bao 4 means 4 chosen main balls + all 31 remaining balls = 31 tickets per special ball.
        // Total tickets = 31 * specialCount.
        if (m === 4) {
          // All 31 combinations have 4 matching main balls.
          // Wait, actually:
          // 1 combination has 5 matching balls (because 1 of the 31 remaining is the 5th drawn ball).
          // 30 combinations have 4 matching balls.
          
          if (matchedSpecial) {
             j1 += 1;
             j2 += 1 * (specialCount - 1);
             p1 += 30;
             p2 += 30 * (specialCount - 1);
          } else {
             j2 += 1 * specialCount;
             p2 += 30 * specialCount;
          }
        } else if (m === 3) {
          // 2 combinations have 4 matching balls (because 2 of the 31 remaining are the 2 drawn balls).
          // 29 combinations have 3 matching balls.
          if (matchedSpecial) {
             p1 += 2;
             p2 += 2 * (specialCount - 1);
          } else {
             p2 += 2 * specialCount;
          }
          p3 += 29 * specialCount;
        }
      } else {
        const c5 = combinationsCount(m, 5);
        if (c5 > 0) {
          if (matchedSpecial) {
             j1 += c5;
             j2 += c5 * (specialCount - 1);
          } else {
             j2 += c5 * specialCount;
          }
        }
        
        const c4 = combinationsCount(m, 4) * combinationsCount(N - m, 1);
        if (c4 > 0) {
          if (matchedSpecial) {
             p1 += c4;
             p2 += c4 * (specialCount - 1);
          } else {
             p2 += c4 * specialCount;
          }
        }
        
        p3 += combinationsCount(m, 3) * combinationsCount(N - m, 2) * specialCount;
        if (matchedSpecial) {
          p3 += combinationsCount(m, 2) * combinationsCount(N - m, 3); // The matched special gives prize 3 even for 2 main balls. But what about the other special balls?
          // For the tickets with 2 main balls:
          // Only the ones with the matched special ball win prize 3. The others win nothing.
        }
      }
    }
    const drawWon`;

content = content.replace(oldBlock, newBlock);
fs.writeFileSync('server.ts', content);
