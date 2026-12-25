// Compiles src to dist. The packages next door are plain TypeScript that Node runs by itself.
import { transformFile } from '@swc/core';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = join(dirname(fileURLToPath(import.meta.url)), '..'), src = join(home, 'src'), dist = join(home, 'dist');
rmSync(dist, { recursive: true, force: true });
const files = readdirSync(src, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith('.ts')).map((f) => join(f.parentPath, f.name));
await Promise.all(files.map(async (file) => {
  const { code, map } = await transformFile(file, { sourceMaps: true, module: { type: 'es6' }, jsc: { target: 'es2022', parser: { syntax: 'typescript', decorators: true }, transform: { legacyDecorator: true, decoratorMetadata: true }, keepClassNames: true } });
  const to = join(dist, relative(src, file)).replace(/\.ts$/, '.js'); mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, `${code.replace(/(from\s+|import\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\.ts\2/g, '$1$2$3.js$2')}\n//# sourceMappingURL=${to.split(/[\\/]/).pop()}.map\n`); writeFileSync(`${to}.map`, map);
}));
console.log(`Built ${files.length} files`);
