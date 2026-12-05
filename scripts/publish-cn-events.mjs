import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const noPush = args.includes('--no-push')
const skipSync = args.includes('--no-sync')

function parseMessageFlag(argv) {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '-m' || argv[i] === '--message') {
      return argv[i + 1] || null
    }
    if (argv[i].startsWith('--message=')) {
      return argv[i].slice('--message='.length) || null
    }
  }
  return null
}

function run(cmd, cmdArgs, options = {}) {
  const { capture = false, allowFailure = false, shell = false } = options
  const res = spawnSync(cmd, cmdArgs, {
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf8',
    shell,
  })
  if (res.error) {
    if (allowFailure) return res
    throw res.error
  }
  if (res.status !== 0 && !allowFailure) {
    const detail = capture ? (res.stderr || res.stdout || '').trim() : ''
    throw new Error(`Command failed (${res.status}): ${cmd} ${cmdArgs.join(' ')}${detail ? `\n${detail}` : ''}`)
  }
  return res
}

function runNpm(npmArgs, options = {}) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  return run(npmCmd, npmArgs, { shell: process.platform === 'win32', ...options })
}

const eventsPath = resolve('src/data/cnEvents.json')
const trackedTargets = ['src/data/cnEvents.json', 'src/data/goldTrial.js', 'dist']

console.log('[1/5] Validating src/data/cnEvents.json...')
run(process.execPath, ['scripts/validate-cn-events.mjs'])
const eventsData = JSON.parse(await readFile(eventsPath, 'utf8'))
const patchVersion = eventsData.patch.version

if (!skipSync) {
  console.log('[2/5] Syncing with origin/main...')
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { capture: true }).stdout.trim()
  if (branch !== 'main') {
    throw new Error(`Expected branch "main", got "${branch}". Switch to main or pass --no-sync.`)
  }
  // Restore goldTrial.js before pull to avoid conflicts with scheduled GitHub Actions commits.
  run('git', ['checkout', '--', 'src/data/goldTrial.js'], { allowFailure: true })
  run('git', ['pull', '--rebase', '--autostash', 'origin', 'main'])
} else {
  console.log('[2/5] Skipping origin/main sync (--no-sync).')
}

console.log('[3/5] Refreshing Golden Trial data...')
const goldRes = run(process.execPath, ['scripts/update-gold-trial.mjs'], { allowFailure: true })
if (goldRes.status !== 0) {
  console.warn('Warning: failed to refresh Golden Trial from official API; keeping existing src/data/goldTrial.js.')
}

console.log('[4/5] Building production bundle...')
runNpm(['run', 'build'])

console.log('[5/5] Checking publishable changes...')
const status = run('git', ['status', '--porcelain', '--', ...trackedTargets], { capture: true }).stdout.trim()
if (!status) {
  console.log('No changes in cnEvents.json, goldTrial.js, or dist. Nothing to publish.')
  process.exit(0)
}

console.log('Changed files:')
console.log(status)

if (dryRun) {
  console.log('Dry run complete (--dry-run): skipped commit and push.')
  process.exit(0)
}

const customMessage = parseMessageFlag(args)
const commitMessage = customMessage || `Update CN patch ${patchVersion} and activities`

run('git', ['add', '-A', '--', ...trackedTargets])
run('git', ['commit', '-m', commitMessage])

if (noPush) {
  console.log(`Committed locally ("${commitMessage}"); skipped push (--no-push).`)
} else {
  run('git', ['push', 'origin', 'main'])
  console.log(`Published to origin/main ("${commitMessage}").`)
}
