import fs from "fs";
import path from "path";

interface DrawRecord {
  date: string;
  id: string;
  period?: string;
  result: number[];
  page?: number;
  process_time?: string;
}

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      },
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (!res.ok) return "";
    return await res.text();
  } catch (err) {
    clearTimeout(timeoutId);
    return "";
  }
}

function parseDraws(html: string): DrawRecord[] {
  const draws: DrawRecord[] = [];
  const regex = /<div class="title_tt">Kỳ vé #(\d+) \| [^,]+, (\d{2})\/(\d{2})\/(\d{4}) - (\d{2})H<\/div>\s*<div class="box_ketqua">([\s\S]*?)<\/div>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const id = match[1].padStart(5, "0");
    const date = `${match[4]}-${match[3]}-${match[2]}`;
    const period = `${match[5]}:00`;
    const ballHtml = match[6];
    const balls = Array.from(ballHtml.matchAll(/<span class="[^"]*ball[^"]*">(\d+)<\/span>/g)).map(m => parseInt(m[1], 10));
    if (balls.length >= 6) {
      draws.push({
        id,
        date,
        period,
        result: balls,
        page: Math.floor(parseInt(id, 10) / 10) + 1,
        process_time: `${date} ${period}:00.000000`
      });
    }
  }
  return draws;
}

async function run() {
  const allDraws = new Map<string, DrawRecord>();

  // 1. Fetch current latest page
  console.log("Fetching latest page...");
  const mainHtml = await fetchHtml("https://www.ketquadientoan.com/ket-qua-xo-so-dien-toan-lotto-535.html");
  const mainDraws = parseDraws(mainHtml);
  for (const d of mainDraws) {
    allDraws.set(d.id, d);
  }
  console.log(`Fetched ${mainDraws.length} draws from main page. Latest: ${mainDraws[0]?.id}`);

  // 2. Fetch past dates in steps of 2 days (each page contains 5 draws = 2.5 days)
  const baseDate = new Date(2026, 8, 6); // Sep 6, 2026
  const datesToFetch: string[] = [];
  for (let d = 2; d <= 80; d += 2) {
    const curDate = new Date(baseDate.getTime() - d * 24 * 60 * 60 * 1000);
    const day = String(curDate.getDate()).padStart(2, "0");
    const month = String(curDate.getMonth() + 1).padStart(2, "0");
    const year = curDate.getFullYear();
    datesToFetch.push(`${day}-${month}-${year}`);
  }

  console.log(`Fetching ${datesToFetch.length} date endpoints...`);
  // Process in batches of 4
  for (let i = 0; i < datesToFetch.length; i += 4) {
    const batch = datesToFetch.slice(i, i + 4);
    await Promise.all(
      batch.map(async (dateSlug) => {
        const url = `https://www.ketquadientoan.com/ket-qua-xo-so-dien-toan-lotto-535/${dateSlug}.html`;
        const html = await fetchHtml(url);
        const parsed = parseDraws(html);
        for (const d of parsed) {
          allDraws.set(d.id, d);
        }
      })
    );
    process.stdout.write(`.`);
    await new Promise(r => setTimeout(r, 200));
  }
  console.log(`\nTotal real draws collected: ${allDraws.size}`);

  const sortedReal = Array.from(allDraws.values()).sort((a, b) => parseInt(a.id, 10) - parseInt(b.id, 10));
  console.log(`Real range: #${sortedReal[0]?.id} to #${sortedReal[sortedReal.length - 1]?.id}`);

  // Load existing lotto535.jsonl
  const filePath = path.join(process.cwd(), "data", "lotto535.jsonl");
  const lines = fs.readFileSync(filePath, "utf-8").trim().split("\n");
  const existingMap = new Map<string, DrawRecord>();
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const d: DrawRecord = JSON.parse(line);
      existingMap.set(d.id, d);
    } catch {}
  }

  // Update existingMap with real draws
  let updatedCount = 0;
  for (const realDraw of sortedReal) {
    existingMap.set(realDraw.id, realDraw);
    updatedCount++;
  }

  const finalDraws = Array.from(existingMap.values()).sort((a, b) => parseInt(a.id, 10) - parseInt(b.id, 10));
  const newContent = finalDraws.map(d => JSON.stringify(d)).join("\n") + "\n";
  fs.writeFileSync(filePath, newContent, "utf-8");
  console.log(`Successfully updated lotto535.jsonl! Total records: ${finalDraws.length}, Real draws inserted: ${updatedCount}`);
}

run();
