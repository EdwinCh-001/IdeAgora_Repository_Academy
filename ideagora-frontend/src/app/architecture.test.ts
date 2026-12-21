import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const srcRoot = path.resolve(process.cwd(), 'src')

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(fullPath)
    return /\.(ts|tsx)$/.test(entry.name) ? [fullPath] : []
  })
}

function productionSourceFiles(directory: string): string[] {
  return sourceFiles(directory).filter(
    (file) => !/\.(test|spec)\.(ts|tsx)$/.test(file),
  )
}

function importsFrom(source: string): string[] {
  const moduleImports = Array.from(
    source.matchAll(/\b(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]/g),
    (match) => match[1],
  )
  const relativeReferences = Array.from(
    source.matchAll(/['"](\.{1,2}\/[^'"]+)['"]/g),
    (match) => match[1],
  )
  return [...new Set([...moduleImports, ...relativeReferences])]
}

function layerPath(file: string): string[] {
  return path.relative(srcRoot, file).split(path.sep)
}

describe('Feature-Sliced Design architecture', () => {
  it('keeps route components out of features', () => {
    const featurePages = productionSourceFiles(path.join(srcRoot, 'features'))
      .filter((file) => file.includes(`${path.sep}pages${path.sep}`))
    expect(featurePages).toEqual([])
  })

  it('does not let shared depend on higher layers', () => {
    const sharedFiles = productionSourceFiles(path.join(srcRoot, 'shared'))
    const violations = sharedFiles.filter((file) =>
      /from ['"][^'"]*(features|pages|widgets|entities)\//.test(
        fs.readFileSync(file, 'utf8'),
      ),
    )
    expect(violations).toEqual([])
  })

  it('enforces layer direction and public APIs for cross-slice imports', () => {
    const allowedDependencies: Record<string, string[]> = {
      app: ['app', 'pages', 'widgets', 'features', 'entities', 'shared'],
      pages: ['pages', 'widgets', 'features', 'entities', 'shared'],
      widgets: ['widgets', 'features', 'entities', 'shared'],
      features: ['features', 'entities', 'shared'],
      entities: ['entities', 'shared'],
      shared: ['shared'],
    }
    const violations: string[] = []

    for (const file of productionSourceFiles(srcRoot)) {
      const source = fs.readFileSync(file, 'utf8')
      const sourcePath = layerPath(file)
      const sourceLayer = sourcePath[0]
      const sourceSlice = sourcePath[1]

      for (const importPath of importsFrom(source)) {
        if (!importPath.startsWith('.')) continue

        const target = path.resolve(path.dirname(file), importPath)
        const targetPath = layerPath(target)
        const targetLayer = targetPath[0]
        if (!allowedDependencies[sourceLayer]?.includes(targetLayer)) {
          violations.push(
            `${path.relative(srcRoot, file)} -> ${importPath} (forbidden layer ${targetLayer})`,
          )
          continue
        }

        const targetSlice = targetPath[1]
        const sameSlice =
          sourceLayer === targetLayer &&
          sourceSlice !== undefined &&
          targetSlice !== undefined &&
          sourceSlice === targetSlice
        if (
          ['pages', 'widgets', 'features', 'entities'].includes(targetLayer) &&
          targetPath.length > 2 &&
          !sameSlice
        ) {
          violations.push(
            `${path.relative(srcRoot, file)} -> ${importPath} (deep import outside its slice)`,
          )
        }
      }
    }

    expect(violations).toEqual([])
  })
})
