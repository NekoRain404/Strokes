const fs = require('fs');
const path = require('path');
const https = require('https');

const charsDir = path.join(__dirname, '../src/static/chars');
const cacheDir = path.join(__dirname, './cache');
const charDetailCachePath = path.join(cacheDir, 'mapull-char_detail.json');
const charDetailUrl = 'https://raw.githubusercontent.com/mapull/chinese-dictionary/master/character/char_detail.json';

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

function normalizeText(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/[()（）]/g, '')
    .trim();
}

function pickChineseMeaning(item) {
  const pronunciations = Array.isArray(item?.pronunciations) ? item.pronunciations : [];
  const sections = [];

  pronunciations.slice(0, 2).forEach((pron) => {
    const explanations = Array.isArray(pron?.explanations) ? pron.explanations : [];
    const meanings = explanations
      .map((exp) => normalizeText(exp?.content))
      .filter(Boolean)
      .slice(0, 3);
    if (meanings.length > 0) {
      sections.push(`【${pron.pinyin}】${meanings.join('；')}`);
    }
  });

  return sections.join('\n');
}

function pickChineseWords(item, char) {
  const pronunciations = Array.isArray(item?.pronunciations) ? item.pronunciations : [];
  const entries = [];
  const seen = new Set();

  pronunciations.forEach((pron) => {
    const explanations = Array.isArray(pron?.explanations) ? pron.explanations : [];
    explanations.forEach((exp) => {
      const words = Array.isArray(exp?.words) ? exp.words : [];
      words.forEach((wordItem) => {
        const word = normalizeText(wordItem?.word);
        const text = normalizeText(wordItem?.text);
        if (!word || word.length < 2 || word.length > 6) return;
        if (!word.includes(char)) return;
        if (seen.has(word)) return;
        seen.add(word);
        entries.push({
          word,
          pinyin: pron?.pinyin || '',
          meanings: text ? [text] : [],
        });
      });
    });
  });

  entries.sort((a, b) => {
    const aScore = (a.word.startsWith(char) ? 10 : 0) + (a.word.length === 2 ? 5 : 0);
    const bScore = (b.word.startsWith(char) ? 10 : 0) + (b.word.length === 2 ? 5 : 0);
    return bScore - aScore || a.word.length - b.word.length;
  });

  return entries.slice(0, 8);
}

async function main() {
  ensureDir(cacheDir);

  if (!fs.existsSync(charsDir)) {
    throw new Error(`字库目录不存在: ${charsDir}`);
  }

  if (!fs.existsSync(charDetailCachePath)) {
    console.log('正在下载中文汉字详解数据...');
    await download(charDetailUrl, charDetailCachePath);
  } else {
    console.log('使用本地缓存的中文汉字详解数据...');
  }

  const rawText = fs.readFileSync(charDetailCachePath, 'utf8').trim();
  const detailList = JSON.parse(rawText.startsWith('[') ? rawText : `[${rawText}]`);
  const detailMap = new Map(detailList.map((item) => [item.char, item]));
  const files = fs.readdirSync(charsDir).filter((file) => file.endsWith('.json'));

  let updatedCount = 0;
  let matchedCount = 0;

  files.forEach((file, index) => {
    const filePath = path.join(charsDir, file);
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const char = file.replace(/\.json$/, '');
    const detail = detailMap.get(char);

    if (!detail) return;
    matchedCount += 1;

    const chineseMeaning = pickChineseMeaning(detail);
    const chineseWordEntries = pickChineseWords(detail, char);

    const merged = {
      ...payload,
      ...(chineseMeaning ? { chineseMeaning } : {}),
      ...(chineseWordEntries.length > 0
        ? {
            chineseWordEntries,
            chineseWords: chineseWordEntries.map((item) => item.word),
          }
        : {}),
    };

    if (JSON.stringify(payload) !== JSON.stringify(merged)) {
      fs.writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n');
      updatedCount += 1;
    }

    if (index > 0 && index % 2000 === 0) {
      console.log(`已处理 ${index} 个字...`);
    }
  });

  console.log(`中文详解匹配到 ${matchedCount} 个字，更新了 ${updatedCount} 个字。`);
}

main().catch((err) => {
  console.error('中文详解增强失败:', err);
  process.exit(1);
});
