export const baiduOcrConfig = {
  apiKey: 'B4BZ0JQQAfQsn4MLAGN7ktfN',
  secretKey: 'vDLrTMmDoF90IMR2U8hTk6aARG2KBZ4Z',
  tokenEndpoint: 'https://aip.baidubce.com/oauth/2.0/token',
  generalEndpoint: 'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic',
  handwritingEndpoint: 'https://aip.baidubce.com/rest/2.0/ocr/v1/handwriting',
};

export const isBaiduOcrConfigured = () => {
  return Boolean(baiduOcrConfig.apiKey && baiduOcrConfig.secretKey);
};
