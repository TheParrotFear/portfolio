// Для веб-демо на сайті-портфоліо: збірка під підпапку, напр. WEB_BASE_URL=/repetytsiia
module.exports = ({ config }) =>
  process.env.WEB_BASE_URL ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL } } : config;
