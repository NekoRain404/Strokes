const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const localSecretsPath = path.join(rootDir, 'src/config/baidu.local.json');
const manifestPath = path.join(rootDir, 'src/manifest.json');

if (!fs.existsSync(localSecretsPath)) {
  console.error('[secrets] 缺少本地私有配置: src/config/baidu.local.json');
  process.exit(1);
}

const localSecrets = JSON.parse(fs.readFileSync(localSecretsPath, 'utf8'));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const speech = localSecrets?.speech || {};
manifest['app-plus'] = manifest['app-plus'] || {};
manifest['app-plus'].distribute = manifest['app-plus'].distribute || {};
manifest['app-plus'].distribute.sdkConfigs = manifest['app-plus'].distribute.sdkConfigs || {};
manifest['app-plus'].distribute.sdkConfigs.speech = manifest['app-plus'].distribute.sdkConfigs.speech || {};
manifest['app-plus'].distribute.sdkConfigs.speech.baidu = {
  appid: String(speech.appId || ''),
  apikey: String(speech.apiKey || ''),
  secretkey: String(speech.secretKey || ''),
};

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 4)}\n`, 'utf8');
console.log('[secrets] 已将本地语音密钥同步到 src/manifest.json');
