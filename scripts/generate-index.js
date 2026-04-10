const fs = require('fs');
const path = require('path');

const charsDir = path.join(__dirname, '../src/static/chars');
const indexPath = path.join(__dirname, '../src/data/char_index.json');

console.log('正在为 9500+ 汉字建立索引...');

fs.readdir(charsDir, (err, files) => {
  if (err) {
    console.error('读取目录失败:', err);
    return;
  }

  const indexData = [];
  const jsonFiles = files.filter(f => f.endsWith('.json'));

  jsonFiles.forEach((file, i) => {
    try {
      // 这里的汉字通常就是文件名（去后缀）
      const char = file.replace('.json', '');
      // 为了更精准，我们也可以读取文件内容获取拼音，但这里由于性能考虑，
      // 我们先基于文件名建立基础索引，后续如果需要拼音搜索再深度扫描。
      indexData.push(char);
      
      if (i % 2000 === 0) console.log(`已扫描 ${i} 个字...`);
    } catch (e) {}
  });

  fs.writeFileSync(indexPath, JSON.stringify(indexData));
  console.log(`索引建立完成！共计 ${indexData.length} 个汉字。`);
});
