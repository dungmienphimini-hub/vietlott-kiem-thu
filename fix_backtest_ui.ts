import fs from 'fs';
let content = fs.readFileSync('src/components/BacktestSimView.tsx', 'utf8');

// The Backtest logic assumes spec is a single number.
// If it's an array from Bao generator, we need to pass the array to the API

content = content.replace(
  /specialNumber: is535 \? spec : undefined/g,
  'specialNumber: is535 ? spec : undefined'
);
// It was already spec, which is passed in as the array from JackpotHunter.

// However, selectedSpecial state is only defined as "number | undefined"
content = content.replace(
  /const \[selectedSpecial, setSelectedSpecial\] = useState<number \| undefined>\(/,
  'const [selectedSpecial, setSelectedSpecial] = useState<number | number[] | undefined>('
);

// We should also adjust the rendering in Backtest to show multiple specials if needed
const oldSpecialBox = /\{is535 && selectedSpecial !== undefined && \([\s\S]*?<div className="w-10 h-10 rounded-full bg-fuchsia-500\/20 border-2 border-fuchsia-400 flex items-center justify-center font-black text-fuchsia-300 shadow-\[0_0_15px_rgba\(217,70,239,0\.2\)\]">[\s\S]*?\{selectedSpecial\.toString\(\)\.padStart\(2, '0'\)\}[\s\S]*?<\/div>[\s\S]*?\)\}/;
const newSpecialBox = `
              {is535 && selectedSpecial !== undefined && (
                <>
                  <div className="w-1 border-l-2 border-dashed border-slate-700 mx-2 h-10"></div>
                  {Array.isArray(selectedSpecial) ? (
                     selectedSpecial.map((s, i) => (
                       <div key={'s-'+i} className="w-10 h-10 rounded-full bg-fuchsia-500/20 border-2 border-fuchsia-400 flex items-center justify-center font-black text-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.2)]">
                         {s.toString().padStart(2, '0')}
                       </div>
                     ))
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-fuchsia-500/20 border-2 border-fuchsia-400 flex items-center justify-center font-black text-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.2)]">
                      {selectedSpecial.toString().padStart(2, '0')}
                    </div>
                  )}
                </>
              )}
`;

content = content.replace(oldSpecialBox, newSpecialBox);
fs.writeFileSync('src/components/BacktestSimView.tsx', content);
