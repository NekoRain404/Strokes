const fs = require('fs');
const path = require('path');

const charsDir = path.join(__dirname, '../src/static/chars');
const cachePath = path.join(__dirname, './cache/mapull-word.json');

function normalizeText(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSchoolSafe(entry) {
  const text = `${entry.word} ${entry.explanation}`.toLowerCase();
  const blockedWords = [
    '我丈',
    '我仪',
    '我咱',
    '我师',
    '我曹',
    '我每',
    '我伲',
    '我侬',
    '我山',
    '我人',
  ];
  const blocked = [
    '粗口',
    '脏话',
    '方言',
    '佛教',
    '文言',
    '口语',
    '俗称',
    '俗作',
    '口头',
    '古同',
    '古代',
    '古义',
    '古书',
    '古代',
    '旧时',
    '旧称',
    '敬称',
    '讳称',
    '谦辞',
    '敬辞',
    '讹字',
    '异体',
    '繁体',
    '通“',
    '喻',
    '借指',
    '代称',
    '特指',
    '俚语',
    '俗语',
    '詈词',
    '骂人',
    '性行为',
    '性交',
    '阴道',
    '阳具',
    'fuck',
    'wtf',
    'bosh',
  ];
  if (blockedWords.includes(entry.word)) return false;
  return !blocked.some((item) => text.includes(item));
}

function rankEntries(char, entries) {
  return entries
    .map((entry) => {
      let score = 0;
      if (entry.word.startsWith(char)) score += 20;
      if (entry.word.length === 2) score += 12;
      if (entry.word.length === 3) score += 6;
      if (entry.explanation) score += 5;
      if (entry.explanation.includes('代词')) score += 8;
      if (entry.explanation.includes('常用')) score += 5;
      if (entry.explanation.includes('称自己')) score += 3;
      if (entry.explanation.includes('我们家')) score += 3;
      if (entry.explanation.includes('包括自己在内')) score += 4;
      return { ...entry, score };
    })
    .sort((a, b) => b.score - a.score || a.word.length - b.word.length)
    .slice(0, 8)
    .map(({ score, ...rest }) => rest);
}

function main() {
  if (!fs.existsSync(cachePath)) {
    throw new Error(`缺少中文词语词库缓存: ${cachePath}`);
  }
  if (!fs.existsSync(charsDir)) {
    throw new Error(`字库目录不存在: ${charsDir}`);
  }

  const words = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  const index = new Map();

  words.forEach((item) => {
    const word = normalizeText(item.word);
    const explanation = normalizeText(item.explanation);
    const pinyin = normalizeText(item.pinyin);
    if (!word || word.length < 2 || word.length > 4) return;
    const entry = { word, explanation, pinyin };
    if (!isSchoolSafe(entry)) return;

    Array.from(new Set(word.split(''))).forEach((char) => {
      if (!index.has(char)) index.set(char, []);
      index.get(char).push(entry);
    });
  });

  const files = fs.readdirSync(charsDir).filter((file) => file.endsWith('.json'));
  let updatedCount = 0;

  files.forEach((file, indexPos) => {
    const char = file.replace(/\.json$/, '');
    const entries = index.get(char) || [];
    if (entries.length === 0) return;

    const filePath = path.join(charsDir, file);
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const ranked = rankEntries(char, entries);
    const merged = {
      ...payload,
      chineseLexiconWordEntries: ranked.map((entry) => ({
        word: entry.word,
        pinyin: entry.pinyin,
        meanings: entry.explanation ? [entry.explanation] : [],
      })),
      chineseLexiconWords: ranked.map((entry) => entry.word),
    };

    if (JSON.stringify(payload) !== JSON.stringify(merged)) {
      fs.writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n');
      updatedCount += 1;
    }

    if (indexPos > 0 && indexPos % 2000 === 0) {
      console.log(`已处理 ${indexPos} 个字...`);
    }
  });

  console.log(`中文词语增强完成，更新了 ${updatedCount} 个字。`);
}

try {
  main();
} catch (err) {
  console.error('中文词语增强失败:', err);
  process.exit(1);
}
