import fs from 'fs';
let content = fs.readFileSync('src/components/BacktestSimView.tsx', 'utf8');
content = content.replace(
  /initialSpecial\?: number;/,
  'initialSpecial?: number | number[];'
);
fs.writeFileSync('src/components/BacktestSimView.tsx', content);
