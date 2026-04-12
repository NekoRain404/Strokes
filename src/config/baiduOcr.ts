import baiduLocalConfig from './baidu.local.json';

export const baiduOcrConfig = baiduLocalConfig.ocr;

export const isBaiduOcrConfigured = () => {
  return Boolean(baiduOcrConfig.apiKey && baiduOcrConfig.secretKey);
};
