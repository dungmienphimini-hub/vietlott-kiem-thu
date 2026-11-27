import React, { useState } from "react";
import { X, Check, PlusCircle, Sparkles, FileText, AlertCircle } from "lucide-react";
import { ProductType, Draw } from "../types";

interface DrawEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductType;
  onSaved: () => void;
  showToast: (msg: string) => void;
  latestDraw?: Draw | null;
}

export function DrawEntryModal({
  isOpen,
  onClose,
  product: initialProduct,
  onSaved,
  showToast,
  latestDraw
}: DrawEntryModalProps) {
  const [product, setProduct] = useState<ProductType>(initialProduct);
  const [drawId, setDrawId] = useState<string>("");
  const [date, setDate] = useState<string>(() => {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  });
  const [period, setPeriod] = useState<"13:00" | "21:00">("21:00");
  const [pasteInput, setPasteInput] = useState<string>("");
  const [mainBalls, setMainBalls] = useState<string[]>(["", "", "", "", "", ""]);
  const [specialBall, setSpecialBall] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    setProduct(initialProduct);
    if (latestDraw) {
      const nextId = (parseInt(latestDraw.id, 10) + 1).toString().padStart(5, "0");
      setDrawId(nextId);
    }
  }, [initialProduct, latestDraw, isOpen]);

  if (!isOpen) return null;

  const is535 = product === "lotto535";
  const is655 = product === "power655";
  const mainCount = is535 ? 5 : 6;
  const maxMain = product === "power645" ? 45 : is655 ? 55 : 35;

  const handlePasteParse = (text: string) => {
    setPasteInput(text);
    setErrorMsg(null);
    const nums = text.match(/\d+/g)?.map(Number) || [];
    if (nums.length >= mainCount) {
      const newMain = nums.slice(0, mainCount).map(String);
      setMainBalls(newMain);
      if (nums.length > mainCount && (is535 || is655)) {
        setSpecialBall(String(nums[mainCount]));
      }
    }
  };

  const handleBallChange = (index: number, val: string) => {
    const next = [...mainBalls];
    next[index] = val;
    setMainBalls(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!drawId.trim()) {
      setErrorMsg("Vui lòng nhập Mã kỳ quay (Ví dụ: 00828 hoặc 01385)");
      return;
    }

    const parsedMain = mainBalls.slice(0, mainCount).map(s => parseInt(s.trim(), 10));
    if (parsedMain.some(isNaN)) {
      setErrorMsg(`Vui lòng điền đủ ${mainCount} số chính`);
      return;
    }

    // Validate ranges
    for (const num of parsedMain) {
      if (num < 1 || num > maxMain) {
        setErrorMsg(`Số ${num} không hợp lệ. Phạm vi số chính là từ 1 đến ${maxMain}.`);
        return;
      }
    }

    // Check duplicate
    const unique = new Set(parsedMain);
    if (unique.size !== parsedMain.length) {
      setErrorMsg("Các quả bóng chính không được trùng nhau!");
      return;
    }

    parsedMain.sort((a, b) => a - b);

    let fullResult = [...parsedMain];

    if (is535) {
      const spec = parseInt(specialBall.trim(), 10);
      if (isNaN(spec) || spec < 1 || spec > 12) {
        setErrorMsg("Lotto 5/35 yêu cầu Số Đặc Biệt trong khoảng từ 1 đến 12");
        return;
      }
      fullResult.push(spec);
    } else if (is655) {
      const spec = parseInt(specialBall.trim(), 10);
      if (!isNaN(spec)) {
        if (spec < 1 || spec > 55) {
          setErrorMsg("Số đặc biệt Power 6/55 phải từ 1 đến 55");
          return;
        }
        fullResult.push(spec);
      }
    }

    const drawPayload: Draw = {
      id: drawId.trim().padStart(5, "0"),
      date: date.trim(),
      result: fullResult,
      process_time: `${date} ${is535 ? period : "18:30"}:00.000000`,
      ...(is535 ? { period } : {})
    };

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/draws/upsert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product, draw: drawPayload })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Không thể lưu kết quả");
      }

      showToast(`✅ Đã lưu kết quả thực tế kỳ #${drawPayload.id} (${product.toUpperCase()}) thành công!`);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Lỗi lưu dữ liệu");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative text-slate-100 flex flex-col gap-5">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <PlusCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Nhập / Cập Nhật Kết Quả Vietlott Thực Tế
              </h2>
              <p className="text-xs text-slate-400">
                Lưu trực tiếp kết quả chính thức từ Vietlott vào cơ sở dữ liệu
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-500/15 border border-rose-500/35 rounded-xl text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {/* Product selector */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Loại Vé Số Vietlott
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setProduct("power655")}
                className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                  product === "power655"
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                    : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                Power 6/55
              </button>
              <button
                type="button"
                onClick={() => setProduct("power645")}
                className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                  product === "power645"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                    : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                Mega 6/45
              </button>
              <button
                type="button"
                onClick={() => setProduct("lotto535")}
                className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                  product === "lotto535"
                    ? "bg-purple-500/20 text-purple-300 border-purple-500/50"
                    : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                Lotto 5/35
              </button>
            </div>
          </div>

          {/* Draw ID & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Mã Kỳ Quay (#ID)
              </label>
              <input
                type="text"
                value={drawId}
                onChange={e => setDrawId(e.target.value)}
                placeholder="VD: 00828"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Ngày Mở Thưởng
              </label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Period (for 5/35) */}
          {is535 && (
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Ca Quay Thưởng
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPeriod("13:00")}
                  className={`py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                    period === "13:00"
                      ? "bg-purple-500/20 text-purple-300 border-purple-500/50"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  Ca 1 (13:00 trưa)
                </button>
                <button
                  type="button"
                  onClick={() => setPeriod("21:00")}
                  className={`py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                    period === "21:00"
                      ? "bg-purple-500/20 text-purple-300 border-purple-500/50"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  Ca 2 (21:00 tối)
                </button>
              </div>
            </div>
          )}

          {/* Quick Paste */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1 flex items-center justify-between">
              <span>Dán Nhanh Dãy Số Kết Quả</span>
              <span className="text-[11px] text-slate-500 font-normal">Tự động nhận diện chuỗi số</span>
            </label>
            <input
              type="text"
              value={pasteInput}
              onChange={e => handlePasteParse(e.target.value)}
              placeholder="VD: 03 17 19 26 34 09 hoặc 3, 17, 19, 26, 34"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Ball Inputs */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              {mainCount} Quả Bóng Chính (1 - {maxMain}) {is535 ? "+ 1 Bóng Đặc Biệt (1 - 12)" : is655 ? "+ 1 Bóng Đặc Biệt (1 - 55)" : ""}
            </label>
            <div className="flex items-center gap-2 flex-wrap justify-center py-2 bg-slate-950/60 rounded-xl border border-slate-800/80 p-3">
              {Array.from({ length: mainCount }).map((_, idx) => (
                <input
                  key={idx}
                  type="number"
                  min="1"
                  max={maxMain}
                  value={mainBalls[idx] || ""}
                  onChange={e => handleBallChange(idx, e.target.value)}
                  placeholder={`#${idx + 1}`}
                  className="w-11 h-11 text-center bg-slate-900 border border-slate-700 text-slate-100 font-bold font-mono text-sm rounded-full focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              ))}

              {is535 && (
                <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-slate-800">
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={specialBall}
                    onChange={e => setSpecialBall(e.target.value)}
                    placeholder="ĐB"
                    title="Số đặc biệt (1-12)"
                    className="w-11 h-11 text-center bg-rose-500/20 border border-rose-500/60 text-rose-300 font-extrabold font-mono text-sm rounded-full focus:outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400"
                  />
                </div>
              )}

              {is655 && (
                <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-slate-800">
                  <input
                    type="number"
                    min="1"
                    max="55"
                    value={specialBall}
                    onChange={e => setSpecialBall(e.target.value)}
                    placeholder="JP2"
                    title="Bóng đặc biệt Jackpot 2 (1-55)"
                    className="w-11 h-11 text-center bg-amber-500/20 border border-amber-500/60 text-amber-300 font-extrabold font-mono text-sm rounded-full focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>{isSubmitting ? "Đang lưu..." : "Lưu Kết Quả Vào Database"}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
