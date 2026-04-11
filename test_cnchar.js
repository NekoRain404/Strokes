const cnchar = require('cnchar');
const words = require('cnchar-words');
const idiom = require('cnchar-idiom');
const explain = require('cnchar-explain');

cnchar.use(words, idiom, explain);

console.log("Words for '学':", cnchar.words('学').slice(0, 10));
console.log("Idioms for '学':", cnchar.idiom('学').slice(0, 10));
console.log("Explain for '学':", cnchar.explain('学'));
