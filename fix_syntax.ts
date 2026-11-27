import fs from 'fs';
let content = fs.readFileSync('src/components/JackpotHunterView.tsx', 'utf8');

// I made a typo in the previous fix_state script.
// Let's replace the broken state declaration
content = content.replace(
  /const \[baoType,[\s\S]*?specialBaoType: is535 \? specialBaoType : undefined, setBaoType\] = useState<string>\("bao15"\);/,
  'const [baoType, setBaoType] = useState<string>("bao15");\n  const [specialBaoType, setSpecialBaoType] = useState<string>("auto");'
);

// We still need to pass specialBaoType to the API, let's fix generateBao
content = content.replace(
  /body: JSON\.stringify\(\{\s*baoType\s*\}\)/,
  'body: JSON.stringify({ baoType, specialBaoType: is535 ? specialBaoType : undefined })'
);

fs.writeFileSync('src/components/JackpotHunterView.tsx', content);
