import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const modulesRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../modules',
);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.spec.ts')
      ? [path]
      : [];
  });
}

function importsOf(source: string): string[] {
  const imports: string[] = [];
  const expression =
    /\b(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const match of source.matchAll(expression)) {
    imports.push(match[1]);
  }
  return imports;
}

describe('module dependency boundaries', () => {
  it('keeps domain and application independent from infrastructure', () => {
    const violations: string[] = [];

    for (const moduleDirectory of readdirSync(modulesRoot, {
      withFileTypes: true,
    }).filter((entry) => entry.isDirectory())) {
      const modulePath = join(modulesRoot, moduleDirectory.name);
      for (const file of sourceFiles(modulePath)) {
        const pathParts = relative(modulePath, file).split(/[\\/]/);
        const layer = pathParts[0];
        if (layer !== 'domain' && layer !== 'application') continue;

        for (const imported of importsOf(readFileSync(file, 'utf8'))) {
          const normalizedImport = imported.replace(/\\/g, '/').toLowerCase();
          const importsInfrastructure =
            /(?:^|\/)(?:infraestructure|infrastructure)(?:\/|$)/.test(
              normalizedImport,
            );
          const importsNestFromDomain =
            layer === 'domain' && normalizedImport.startsWith('@nestjs/');

          if (importsInfrastructure || importsNestFromDomain) {
            violations.push(
              `${relative(modulesRoot, file)} -> ${imported}`,
            );
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
