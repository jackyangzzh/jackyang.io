const { execFileSync } = require('node:child_process');
const { test } = require('node:test');

for (const check of ['writing', 'assets']) {
  test(check, () => {
    execFileSync('bundle', ['exec', 'ruby', `_tests/${check}.rb`], {
      env: { ...process.env, JEKYLL_ENV: 'production' },
      stdio: 'inherit',
    });
  });
}
