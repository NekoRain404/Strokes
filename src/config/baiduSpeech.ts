import baiduLocalConfig from './baidu.local.json';

export const baiduSpeechConfig = baiduLocalConfig.speech;

export const isBaiduSpeechConfigured = () => {
  return Boolean(baiduSpeechConfig.appId && baiduSpeechConfig.apiKey && baiduSpeechConfig.secretKey);
};
