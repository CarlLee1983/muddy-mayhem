import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'muddy-offline',
      apply: 'build',
      writeBundle({ dir }) {
        if (!dir) throw new Error('Missing build directory')
        const worker = readFileSync('src/storage/sw.js', 'utf8')
        const hash = createHash('sha256').update(worker)
        const urls = readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter(
            (file) =>
              file.isFile() &&
              file.name !== 'sw.js' &&
              !file.name.startsWith('.'),
          )
          .map(
            (file) =>
              './' +
              relative(dir, join(file.parentPath, file.name)).replaceAll(
                '\\',
                '/',
              ),
          )
          .sort()
        for (const url of urls)
          hash.update(url).update(readFileSync(join(dir, url)))
        writeFileSync(
          join(dir, 'sw.js'),
          `const version = "${hash.digest('hex')}"\nconst assets = ${JSON.stringify(urls)}\n${worker}`,
        )
      },
    },
  ],
})
