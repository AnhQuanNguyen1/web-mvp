const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

assert(
  !indexHtml.includes('Bricolage+Grotesque'),
  'display font should not load Bricolage Grotesque anymore'
);

assert(
  indexHtml.includes('family=Be+Vietnam+Pro:wght@300;400;500;600;700;800'),
  'Be Vietnam Pro should be loaded with the 800 weight for headings'
);

assert(
  styles.includes("--font-display:'Be Vietnam Pro',system-ui,sans-serif;"),
  'display font should use Be Vietnam Pro'
);

assert(
  styles.includes("--font-body:'Be Vietnam Pro',system-ui,sans-serif;"),
  'body font should use Be Vietnam Pro'
);

assert(
  !/letter-spacing:-/.test(styles),
  'font tuning should not use negative letter spacing'
);

console.log('font choice ok');
