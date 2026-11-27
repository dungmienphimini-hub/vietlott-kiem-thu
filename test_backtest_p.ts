import fs from 'fs';
const jackpot = [24, 27, 32, 36, 38, 47];
const sum = jackpot.reduce((a, b) => a + b, 0);
console.log("Power 6/55 Sept 15 Jackpot:", jackpot);
console.log("Sum:", sum);
const odd = jackpot.filter(n => n % 2 !== 0).length;
console.log("Odd Count:", odd, "Even Count:", 6 - odd);
const high = jackpot.filter(n => n > 27).length;
console.log("High Count:", high, "Low Count:", 6 - high);
