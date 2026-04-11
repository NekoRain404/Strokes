const fs = require('fs');
const path = require('path');
const https = require('https');
const { spawnSync } = require('child_process');

const charsDir = path.join(__dirname, '../src/static/chars');
const cacheDir = path.join(__dirname, './cache');
const unihanZipPath = path.join(cacheDir, 'Unihan.zip');
const unihanUrl = 'https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip';

const targetFields = new Set([
  'kDefinition',
  'kMandarin',
  'kRSUnicode',
  'kTotalStrokes',
]);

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

function loadUnihanText(zipPath) {
  const result = spawnSync('unzip', ['-p', zipPath], { encoding: 'utf8', maxBuffer: 1024 * 1024 * 64 });
  if (result.status !== 0) {
    throw new Error(result.stderr || '解压 Unihan.zip 失败');
  }
  return result.stdout;
}

function codepointToChar(token) {
  if (!token || !token.startsWith('U+')) return '';
  try {
    return String.fromCodePoint(parseInt(token.slice(2), 16));
  } catch (e) {
    return '';
  }
}

function parseUnihan(text) {
  const map = new Map();
  text.split('\n').forEach((line) => {
    if (!line || line.startsWith('#')) return;
    const [codepoint, field, rawValue] = line.split('\t');
    if (!targetFields.has(field) || !rawValue) return;
    const char = codepointToChar(codepoint);
    if (!char) return;
    if (!map.has(char)) map.set(char, {});
    map.get(char)[field] = rawValue.trim();
  });
  return map;
}

function normalizeRSUnicode(value) {
  if (!value) return '';
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(' / ');
}

async function main() {
  ensureDir(cacheDir);

  if (!fs.existsSync(charsDir)) {
    throw new Error(`字库目录不存在: ${charsDir}`);
  }

  if (!fs.existsSync(unihanZipPath)) {
    console.log('正在下载 Unihan.zip...');
    await download(unihanUrl, unihanZipPath);
  } else {
    console.log('使用本地缓存的 Unihan.zip...');
  }

  const text = loadUnihanText(unihanZipPath);
  const unihanMap = parseUnihan(text);
  const files = fs.readdirSync(charsDir).filter((file) => file.endsWith('.json'));
  let updatedCount = 0;
  let matchedCount = 0;

  files.forEach((file, index) => {
    const filePath = path.join(charsDir, file);
    const raw = fs.readFileSync(filePath, 'utf8');
    const payload = JSON.parse(raw);
    const char = file.replace(/\.json$/, '');
    const entry = unihanMap.get(char);

    if (!entry) return;
    matchedCount += 1;

    const merged = {
      ...payload,
      ...(entry.kDefinition ? { unihanDefinition: entry.kDefinition } : {}),
      ...(entry.kMandarin ? { unihanMandarin: entry.kMandarin.split(/\s+/).filter(Boolean) } : {}),
      ...(entry.kRSUnicode ? { unihanRSUnicode: normalizeRSUnicode(entry.kRSUnicode) } : {}),
      ...(entry.kTotalStrokes ? { unihanTotalStrokes: entry.kTotalStrokes } : {}),
    };

    if (JSON.stringify(payload) !== JSON.stringify(merged)) {
      fs.writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n');
      updatedCount += 1;
    }

    if (index > 0 && index % 2000 === 0) {
      console.log(`已校验 ${index} 个字...`);
    }
  });

  console.log(`Unihan 匹配到 ${matchedCount} 个字，更新了 ${updatedCount} 个字。`);
}

main().catch((err) => {
  console.error('Unihan 增强失败:', err);
  process.exit(1);
});
