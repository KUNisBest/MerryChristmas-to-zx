import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const viteCli = fileURLToPath(new URL('./node_modules/vite/bin/vite.js', root))
const playwrightCli = fileURLToPath(new URL('./node_modules/@playwright/test/cli.js', root))
const baseUrl = 'http://127.0.0.1:8783/'

const server = spawn(
  process.execPath,
  [viteCli, 'preview', '--port', '8783', '--strictPort'],
  {
    cwd: fileURLToPath(root),
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  },
)

server.stderr.on('data', (chunk) => process.stderr.write(chunk))

async function waitForServer() {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Vite preview exited early with code ${server.exitCode}`)
    }
    try {
      const response = await fetch(baseUrl)
      if (response.ok) return
    } catch {
      // Server has not started accepting connections yet.
    }
    await delay(150)
  }
  throw new Error('Timed out waiting for Vite preview')
}

async function stopServer() {
  if (server.exitCode !== null) return
  server.kill()
  await Promise.race([once(server, 'exit'), delay(1_500)])
  if (server.exitCode === null) server.kill('SIGKILL')
}

let exitCode = 1
try {
  await waitForServer()
  const tests = spawn(process.execPath, [playwrightCli, 'test'], {
    cwd: fileURLToPath(root),
    stdio: 'inherit',
    env: process.env,
    windowsHide: true,
  })
  const [code] = await once(tests, 'exit')
  exitCode = typeof code === 'number' ? code : 1
} finally {
  await stopServer()
}

process.exitCode = exitCode
