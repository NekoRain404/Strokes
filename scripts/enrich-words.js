const fs = require('fs');
const path = require('path');
const https = require('https');
const zlib = require('zlib');

const charsDir = path.join(__dirname, '../src/static/chars');
const cacheDir = path.join(__dirname, './cache');
const cedictCachePath = path.join(cacheDir, 'cedict_1_0_ts_utf-8_mdbg.txt.gz');
const cedictUrl = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz';

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`下载失败: HTTP ${res.statusCode}`));
        return;
      }
      res.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => reject(err));
    });
  });
}

function loadCedictText(filePath) {
  const gz = fs.readFileSync(filePath);
  return zlib.gunzipSync(gz).toString('utf8');
}

function parseCedictLine(line) {
  if (!line || line.startsWith('#')) return null;
  const match = line.match(/^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/$/);
  if (!match) return null;
  const [, traditional, simplified, pinyin, rawMeanings] = match;
  const meanings = rawMeanings
    .split('/')
    .map((item) => item.trim())
    .filter(Boolean);
  return {
    traditional,
    simplified,
    pinyin,
    meanings,
  };
}

function isUsefulWord(word) {
  if (!word) return false;
  if (word.length < 2 || word.length > 4) return false;
  if (/^[A-Za-z0-9]+$/.test(word)) return false;
  return true;
}

function isSchoolSafeEntry(entry) {
  const text = entry.meanings.join(' ; ').toLowerCase();
  const blocked = [
    'slang',
    'vulgar',
    'obscene',
    'profanity',
    'exclamation',
    'interjection',
    'substitute for',
    'fuck',
    'wtf',
    'damn',
    'variant of',
    'old variant',
    'surname',
    'our company',
    'used in business correspondence',
  ];
  return !blocked.some((item) => text.includes(item));
}

function rankWordsForChar(char, entries) {
  const scored = entries.map((entry) => {
    let score = 0;
    if (entry.simplified.startsWith(char)) score += 30;
    if (entry.simplified.endsWith(char)) score += 12;
    if (entry.simplified.length === 2) score += 20;
    if (entry.simplified.length === 4) score += 8;
    if (entry.meanings.length > 0) score += 5;
    return { ...entry, score };
  });

  scored.sort((a, b) => b.score - a.score || a.simplified.length - b.simplified.length);
  return scored.slice(0, 8);
}

async function main() {
  ensureDir(cacheDir);

  if (!fs.existsSync(charsDir)) {
    throw new Error(`字库目录不存在: ${charsDir}`);
  }

  if (!fs.existsSync(cedictCachePath)) {
    console.log('正在下载 CC-CEDICT 词典源...');
    await download(cedictUrl, cedictCachePath);
  } else {
    console.log('使用本地缓存的 CC-CEDICT 词典源...');
  }

  const cedictText = loadCedictText(cedictCachePath);
  const index = new Map();

  cedictText.split('\n').forEach((line) => {
    const entry = parseCedictLine(line.trim());
    if (!entry || !isUsefulWord(entry.simplified) || !isSchoolSafeEntry(entry)) return;

    Array.from(new Set(entry.simplified.split(''))).forEach((char) => {
      if (!index.has(char)) index.set(char, []);
      index.get(char).push(entry);
    });
  });

  const files = fs.readdirSync(charsDir).filter((file) => file.endsWith('.json'));
  let updatedCount = 0;

  files.forEach((file, idx) => {
    const filePath = path.join(charsDir, file);
    const raw = fs.readFileSync(filePath, 'utf8');
    const payload = JSON.parse(raw);
    const char = file.replace(/\.json$/, '');
    const entries = index.get(char) || [];

    if (entries.length === 0) return;

    const ranked = rankWordsForChar(char, entries);
    const words = ranked.map((item) => item.simplified);
    const wordEntries = ranked.map((item) => ({
      word: item.simplified,
      pinyin: item.pinyin,
      meanings: item.meanings.slice(0, 2),
    }));

    const merged = {
      ...payload,
      words,
      wordEntries,
    };

    if (JSON.stringify(payload) !== JSON.stringify(merged)) {
      fs.writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n');
      updatedCount += 1;
    }

    if (idx > 0 && idx % 2000 === 0) {
      console.log(`已处理 ${idx} 个字...`);
    }
  });

  console.log(`词组增强完成，更新了 ${updatedCount} 个字。`);
}

main().catch((err) => {
  console.error('词组增强失败:', err);
  process.exit(1);
});
