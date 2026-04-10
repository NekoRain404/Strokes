const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '../node_modules/hanzi-writer-data');
const destDir = path.join(__dirname, '../src/static/chars');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

console.log('开始同步汉字库数据...');

fs.readdir(srcDir, (err, files) => {
  if (err) {
    console.error('读取源目录失败:', err);
    return;
  }

  const jsonFiles = files.filter(file => file.endsWith('.json'));
  let count = 0;

  jsonFiles.forEach(file => {
    fs.copyFile(path.join(srcDir, file), path.join(destDir, file), err => {
      if (err) {
        console.error(`复制文件 ${file} 失败:`, err);
      } else {
        count++;
        if (count % 1000 === 0) {
          console.log(`已同步 ${count} 个汉字...`);
        }
        if (count === jsonFiles.length) {
          console.log(`同步完成！共计 ${count} 个汉字。`);
        }
      }
    });
  });
});
