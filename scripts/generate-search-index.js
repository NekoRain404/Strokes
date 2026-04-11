const fs = require('fs');
const path = require('path');
const https = require('https');

const charsDir = path.join(__dirname, '../src/static/chars');
const dataDir = path.join(__dirname, '../src/data');
const outputPath = path.join(dataDir, 'search_index.json');
const cacheDir = path.join(__dirname, './cache');
const commonCachePath = path.join(cacheDir, 'mapull-char_common.json');
const commonUrl = 'https://raw.githubusercontent.com/mapull/chinese-dictionary/master/character/common/char_common.json';

const textbookPriority = ['天', '地', '人', '你', '我', '他', '一', '二', '三', '金', '木', '水', '火', '土', '学', '习', '写', '字'];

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
      file.on('finish', () => file.close(resolve));
    }).on('error', (err) => {
      fs.unlink(dest, () => reject(err));
    });
  });
}

function isSearchableChar(char) {
  return typeof char === 'string' && /^[\u4E00-\u9FFF]$/.test(char);
}

async function main() {
  ensureDir(cacheDir);
  ensureDir(dataDir);

  if (!fs.existsSync(commonCachePath)) {
    console.log('正在下载常用字频数据...');
    await download(commonUrl, commonCachePath);
  }

  const commonList = JSON.parse(fs.readFileSync(commonCachePath, 'utf8'));
  const commonRank = new Map();
  commonList.forEach((item, index) => {
    if (item && isSearchableChar(item.char)) {
      commonRank.set(item.char, index);
    }
  });

  const textbookRank = new Map(textbookPriority.map((char, index) => [char, index]));
  const files = fs.readdirSync(charsDir).filter((file) => file.endsWith('.json'));
  const chars = Array.from(new Set(files.map((file) => file.replace(/\.json$/, '')).filter(isSearchableChar)));

  chars.sort((a, b) => {
    const aTextbook = textbookRank.has(a) ? textbookRank.get(a) : Infinity;
    const bTextbook = textbookRank.has(b) ? textbookRank.get(b) : Infinity;
    if (aTextbook !== bTextbook) return aTextbook - bTextbook;

    const aCommon = commonRank.has(a) ? commonRank.get(a) : Infinity;
    const bCommon = commonRank.has(b) ? commonRank.get(b) : Infinity;
    if (aCommon !== bCommon) return aCommon - bCommon;

    return a.localeCompare(b, 'zh-Hans-CN');
  });

  fs.writeFileSync(outputPath, JSON.stringify(chars, null, 2) + '\n');
  console.log(`搜索索引生成完成，共 ${chars.length} 个可搜索汉字。`);
}

main().catch((err) => {
  console.error('生成搜索索引失败:', err);
  process.exit(1);
});
