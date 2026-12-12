const { createServer } = require('http-server');
const { launch } = require('puppeteer-core');

module.exports = async function openSite(t) {
  const server = createServer({ root: '_site', cache: -1 }).server;
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  t.after(async () => {
    try { await browser?.close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  });
  const origin = `http://127.0.0.1:${server.address().port}`;

  browser = await launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    defaultViewport: { width: 390, height: 844 },
  });
  return { browser, origin };
};
