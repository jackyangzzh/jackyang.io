const { describe } = require('node:test');

// Keep all test files in one process so they share a Chrome instance.
describe('Portfolio', { concurrency: 4 }, () => {
  require('./cover.test.cjs');
  require('./ui.test.cjs');
  require('./regressions.test.cjs');
  require('./style.test.cjs');
});
