const { before, after } = require('node:test');
const { createServer } = require('http-server');
const { launch } = require('puppeteer-core');

const server = createServer({ root: '_site', cache: -1 }).server;
let browser;

before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    defaultViewport: { width: 390, height: 844 },
  });
});

after(async () => {
  try { await browser?.close(); }
  finally { await new Promise(resolve => server.close(resolve)); }
});

module.exports = async function openSite(t) {
  const context = await browser.createBrowserContext();
  t.after(() => context.close());
  const page = await context.newPage();
  return { page, origin: `http://127.0.0.1:${server.address().port}` };
};
