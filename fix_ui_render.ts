import fs from 'fs';
let content = fs.readFileSync('src/components/JackpotHunterView.tsx', 'utf8');

// The UI currently expects specialNumber to be a single number.
// We need to update it to map over it if it's an array.

const oldSpecialRender = /\{is535 && baoResult\.specialNumber !== undefined && \([\s\S]*?<div className="w-12 h-12 rounded-full bg-fuchsia-500\/20 border-2 border-fuchsia-400 flex items-center justify-center font-black text-lg text-fuchsia-300 shadow-\[0_0_15px_rgba\(217,70,239,0\.2\)\] ml-4">[\s\S]*?\{baoResult\.specialNumber\.toString\(\)\.padStart\(2, '0'\)\}[\s\S]*?<\/div>[\s\S]*?\)\}/;

const newSpecialRender = `
                {is535 && baoResult.specialNumber !== undefined && (
                  <>
                    <div className="w-1 border-l-2 border-dashed border-slate-700 mx-2"></div>
                    {Array.isArray(baoResult.specialNumber) ? (
                      baoResult.specialNumber.map((sn: number, i: number) => (
                        <div key={'spec-'+i} className="w-12 h-12 rounded-full bg-fuchsia-500/20 border-2 border-fuchsia-400 flex items-center justify-center font-black text-lg text-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.2)]">
                          {sn.toString().padStart(2, '0')}
                        </div>
                      ))
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-fuchsia-500/20 border-2 border-fuchsia-400 flex items-center justify-center font-black text-lg text-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.2)]">
                        {baoResult.specialNumber.toString().padStart(2, '0')}
                      </div>
                    )}
                  </>
                )}
`;

content = content.replace(oldSpecialRender, newSpecialRender);
fs.writeFileSync('src/components/JackpotHunterView.tsx', content);
