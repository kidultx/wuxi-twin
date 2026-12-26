import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discover, root } from './scenes.mjs'

process.chdir(root)
const branch = 'refs/heads/gh-pages'
const files = new Map([
  ['.nojekyll', null],
  ['LICENSE.txt', 'LICENSE'],
  ['index.html', 'dist/index.html']
])
for (const { id } of discover()) {
  const path = 'scenes/' + id + '/index.html'
  files.set(path, 'dist/' + path)
}

// A separate index keeps staged source edits and the checked-out branch intact.
const work = mkdtempSync(join(tmpdir(), 'wuxi-twin-pages-'))
const env = { ...process.env, GIT_INDEX_FILE: join(work, 'index') }
const git = (args, input) => execFileSync('git', args, { env, input, encoding: 'utf8' }).trim()
try {
  const parent = git(['ls-remote', '--heads', 'origin', branch]).split(/\s/)[0]
  if (parent) {
    git(['fetch', '--no-tags', 'origin', branch])
    const paths = git(['ls-tree', '-r', '--name-only', parent]).split('\n')
    const extra = paths.filter((path) => !files.has(path) && !/^scenes\/[a-z0-9-]+\/index\.html$/.test(path))
    if (extra.length || !paths.includes('.nojekyll')) {
      throw Error('Check the existing gh-pages branch before replacing its files: ' + extra.join(', '))
    }
  }

  git(['read-tree', '--empty'])
  for (const [path, local] of files) {
    // Keep the marker file non-empty so macOS Git does not leave an empty
    // stdin hash-object process waiting for EOF during a Pages publish.
    const data = local ? readFileSync(local) : Buffer.from('\n')
    const blob = git(['hash-object', '-w', '--stdin'], data)
    git(['update-index', '--add', '--cacheinfo', '100644,' + blob + ',' + path])
  }
  const tree = git(['write-tree'])
  if (parent && tree === git(['rev-parse', parent + '^{tree}'])) {
    console.log('GitHub Pages is already up to date.')
  } else {
    const parents = parent ? ['-p', parent] : []
    const commit = git(['commit-tree', tree, ...parents, '-m', 'Publish Wuxi Twin to GitHub Pages'])
    git(['push', 'origin', commit + ':' + branch])
    console.log('Published', files.size - 2, 'pages to gh-pages at', commit)
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
