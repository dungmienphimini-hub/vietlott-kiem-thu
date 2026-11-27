import fs from 'fs';
let content = fs.readFileSync('src/types.ts', 'utf8');

// The UI component now requires specialNumber to be an array or undefined
// but the interface still thinks it's a number | undefined
content = content.replace(
  /specialNumber\?: number;/g,
  'specialNumber?: number | number[];'
);

fs.writeFileSync('src/types.ts', content);
