import fs from 'fs';
let content = fs.readFileSync('src/components/JackpotHunterView.tsx', 'utf8');

// We need to add state for specialBaoType if it doesn't exist
if (!content.includes('const [specialBaoType, setSpecialBaoType]')) {
    content = content.replace(
        /const \[baoType, setBaoType\] = useState<string>\("bao9"\);/,
        'const [baoType, setBaoType] = useState<string>("bao9");\n  const [specialBaoType, setSpecialBaoType] = useState<string>("auto");'
    );
}

// When calling generate Bao, we should pass the specialBaoType so backend knows
content = content.replace(
    /baoType,/g,
    'baoType,\n          specialBaoType: is535 ? specialBaoType : undefined,'
);

fs.writeFileSync('src/components/JackpotHunterView.tsx', content);
