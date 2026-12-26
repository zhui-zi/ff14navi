import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const REPOS_FILE = resolve('src/data/dalamudRepos.json')
const CATALOG_FILE = resolve('public/data/dalamud-plugins.json')

async function validate() {
  const reposRaw = await readFile(REPOS_FILE, 'utf8')
  const repos = JSON.parse(reposRaw)
  if (!Array.isArray(repos) || repos.length === 0) {
    throw new Error('src/data/dalamudRepos.json must be a non-empty array')
  }

  const seenIds = new Set()
  for (const repo of repos) {
    if (!repo.id || typeof repo.id !== 'string') throw new Error('Repository missing string id')
    if (seenIds.has(repo.id)) throw new Error(`Duplicate repository id: ${repo.id}`)
    seenIds.add(repo.id)
    if (!repo.name || typeof repo.name !== 'string') throw new Error(`Repository ${repo.id} missing name`)
    try {
      const parsed = new URL(repo.url)
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('invalid protocol')
      }
    } catch {
      throw new Error(`Repository ${repo.id} has invalid url: ${repo.url}`)
    }
  }

  const catalogRaw = await readFile(CATALOG_FILE, 'utf8')
  const catalog = JSON.parse(catalogRaw)
  if (typeof catalog !== 'object' || !Array.isArray(catalog.plugins) || !Array.isArray(catalog.repos)) {
    throw new Error('public/data/dalamud-plugins.json has invalid structure')
  }

  const validCats = new Set((catalog.categories || []).map(c => c.id))
  for (const plugin of catalog.plugins) {
    if (!plugin.id || !plugin.name || !plugin.repoId) {
      throw new Error(`Invalid plugin entry: ${JSON.stringify(plugin).slice(0, 120)}`)
    }
    if (validCats.size > 0 && !validCats.has(plugin.category)) {
      throw new Error(`Plugin ${plugin.id} has unknown category "${plugin.category}"`)
    }
  }

  console.log(
    `[validate:plugins] OK (${catalog.repos.length} repos, ${catalog.plugins.length} plugins, updated ${catalog.updatedAt})`,
  )
}

validate().catch(err => {
  console.error('[validate:plugins] Failed:', err.message)
  process.exitCode = 1
})
