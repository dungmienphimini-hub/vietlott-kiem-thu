import fs from 'fs';
let content = fs.readFileSync('src/components/JackpotHunterView.tsx', 'utf8');
content = content.replace(
  /onNavigateBacktest: \(numbers: number\[\], special\?: number\) => void;/,
  'onNavigateBacktest: (numbers: number[], special?: number | number[]) => void;'
);
fs.writeFileSync('src/components/JackpotHunterView.tsx', content);
