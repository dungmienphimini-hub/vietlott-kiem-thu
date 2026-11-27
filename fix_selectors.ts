import fs from 'fs';
let content = fs.readFileSync('src/components/JackpotHunterView.tsx', 'utf8');

// The current selector doesn't differentiate between products correctly.
// Let's replace the single <select> block with conditional ones based on the rules.

const oldSelectBlock = /<select[\s\S]*?value=\{baoType\}[\s\S]*?onChange=\{\(e\) => setBaoType\(e\.target\.value\)\}[\s\S]*?className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg focus:ring-amber-500 focus:border-amber-500 block w-full p-2\.5 outline-none"[\s\S]*?>[\s\S]*?<\/select>/;

const newSelectBlock = `
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Loại Lưới Bao Bóng Chính</label>
                  <select 
                    value={baoType} 
                    onChange={(e) => setBaoType(e.target.value)}
                    className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg focus:ring-amber-500 focus:border-amber-500 block w-full p-2.5 outline-none"
                  >
                    {is535 ? (
                      <>
                        <option value="bao4">Bao 4 (4 số)</option>
                        <option value="bao6">Bao 6 (6 số)</option>
                        <option value="bao7">Bao 7 (7 số)</option>
                        <option value="bao8">Bao 8 (8 số)</option>
                        <option value="bao9">Bao 9 (9 số)</option>
                      </>
                    ) : (
                      <>
                        <option value="bao5">Bao 5 (5 số)</option>
                        <option value="bao7">Bao 7 (7 số)</option>
                        <option value="bao8">Bao 8 (8 số)</option>
                        <option value="bao9">Bao 9 (9 số)</option>
                        <option value="bao10">Bao 10 (10 số)</option>
                        <option value="bao11">Bao 11 (11 số)</option>
                        <option value="bao12">Bao 12 (12 số)</option>
                      </>
                    )}
                  </select>
                </div>
                {is535 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Bao Bóng Đặc Biệt (1-12)</label>
                    <select 
                      value={specialBaoType || "auto"} 
                      onChange={(e) => setSpecialBaoType(e.target.value)}
                      className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg focus:ring-amber-500 focus:border-amber-500 block w-full p-2.5 outline-none"
                    >
                      <option value="auto">1 Bóng Tối Ưu Nhất (Auto)</option>
                      <option value="2">2 Bóng (Bao 2)</option>
                      <option value="3">3 Bóng (Bao 3)</option>
                      <option value="4">4 Bóng (Bao 4)</option>
                      <option value="5">5 Bóng (Bao 5)</option>
                      <option value="6">6 Bóng (Bao 6)</option>
                      <option value="7">7 Bóng (Bao 7)</option>
                      <option value="8">8 Bóng (Bao 8)</option>
                      <option value="9">9 Bóng (Bao 9)</option>
                      <option value="10">10 Bóng (Bao 10)</option>
                      <option value="12">12 Bóng (Bao 12 - Tất cả)</option>
                    </select>
                  </div>
                )}
              </div>
`;

content = content.replace(oldSelectBlock, newSelectBlock);
fs.writeFileSync('src/components/JackpotHunterView.tsx', content);
