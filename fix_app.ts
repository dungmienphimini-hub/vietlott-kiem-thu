import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf8');
content = content.replace(
  /const \[backtestSpecial, setBacktestSpecial\] = useState<number \| undefined>\(undefined\);/,
  'const [backtestSpecial, setBacktestSpecial] = useState<number | number[] | undefined>(undefined);'
);
fs.writeFileSync('src/App.tsx', content);
