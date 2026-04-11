const fs = require('fs');
const path = require('path');
const https = require('https');

const charsDir = path.join(__dirname, '../src/static/chars');
const cacheDir = path.join(__dirname, './cache');
const dictionaryCachePath = path.join(cacheDir, 'makemeahanzi-dictionary.txt');
const dictionaryUrl = 'https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt';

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

function parseDictionary(text) {
  const map = new Map();
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      try {
        const item = JSON.parse(line);
        if (item && item.character) {
          map.set(item.character, item);
        }
      } catch (e) {}
    });
  return map;
}

function cleanEntry(entry) {
  const next = {};
  if (typeof entry.definition === 'string' && entry.definition.trim()) {
    next.definition = entry.definition.trim();
  }
  if (Array.isArray(entry.pinyin) && entry.pinyin.length > 0) {
    next.dictionaryPinyin = entry.pinyin.filter(Boolean);
  }
  if (typeof entry.decomposition === 'string' && entry.decomposition.trim() && !entry.decomposition.startsWith('？')) {
    next.decomposition = entry.decomposition.trim();
  }
  if (typeof entry.radical === 'string' && entry.radical.trim()) {
    next.radical = entry.radical.trim();
  }
  if (entry.etymology && typeof entry.etymology === 'object') {
    next.etymology = entry.etymology;
  }
  return next;
}

async function main() {
  ensureDir(cacheDir);

  if (!fs.existsSync(charsDir)) {
    throw new Error(`字库目录不存在: ${charsDir}`);
  }

  if (!fs.existsSync(dictionaryCachePath)) {
    console.log('正在下载 Make Me a Hanzi 字典源...');
    await download(dictionaryUrl, dictionaryCachePath);
  } else {
    console.log('使用本地缓存的 Make Me a Hanzi 字典源...');
  }

  const dictionaryText = fs.readFileSync(dictionaryCachePath, 'utf8');
  const dictionaryMap = parseDictionary(dictionaryText);
  const files = fs.readdirSync(charsDir).filter((file) => file.endsWith('.json'));

  let updatedCount = 0;
  let matchedCount = 0;

  files.forEach((file, index) => {
    const filePath = path.join(charsDir, file);
    const raw = fs.readFileSync(filePath, 'utf8');
    const payload = JSON.parse(raw);
    const char = file.replace(/\.json$/, '');
    const entry = dictionaryMap.get(char);

    if (!entry) return;
    matchedCount += 1;

    const merged = {
      ...payload,
      ...cleanEntry(entry),
    };

    if (JSON.stringify(payload) !== JSON.stringify(merged)) {
      fs.writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n');
      updatedCount += 1;
    }

    if (index > 0 && index % 2000 === 0) {
      console.log(`已扫描 ${index} 个字...`);
    }
  });

  console.log(`匹配到 ${matchedCount} 个字，更新了 ${updatedCount} 个字。`);
  console.log('离线字义/结构增强完成。');
}

main().catch((err) => {
  console.error('增强失败:', err);
  process.exit(1);
});
