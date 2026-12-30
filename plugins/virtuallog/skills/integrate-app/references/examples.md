# Examples

From https://github.com/virtuallogio/virtuallog-sample-todo, shortened. Adapt
them to the application: its language, its names, its logger.

- [Server: Node.js and Express](#server-nodejs-and-express)
- [Browser: React, Vue or plain TypeScript](#browser-react-vue-or-plain-typescript)
- [Through the server](#through-the-server)
- [A process, with its duration](#a-process-with-its-duration)
- [Python](#python)

## Server: Node.js and Express

Node.js 18 or later. `AsyncLocalStorage` gives every log the session of the
request it was written in.

```ts
// server/log.ts
import { AsyncLocalStorage } from 'node:async_hooks'

type Level = 'debug' | 'info' | 'warn' | 'error'
type Fields = Record<string, unknown>
export type Session = { userName?: string; sessionId?: string }

export const session = new AsyncLocalStorage<Session>()

const ENDPOINT = process.env.VIRTUALLOG_ENDPOINT
const API_KEY = process.env.VIRTUALLOG_API_KEY

// Never throws: logging must not break the application.
export const send = async (entry: Fields): Promise<void> => {
  if (!ENDPOINT || !API_KEY) return
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': API_KEY },
      body: JSON.stringify(entry),
      signal: AbortSignal.timeout(5000),
    })
    // 207 means that VirtualLog refused the log and says why
    if (res.status !== 201) {
      console.warn(`VirtualLog answered ${res.status}: ${await res.text()}`)
    }
  } catch {
    console.warn('VirtualLog could not be reached')
  }
}

const write = (level: Level) => async (message: string, fields: Fields = {}) => {
  const entry = {
    app: 'my-shop',
    module: 'server',
    ...session.getStore(),
    ...fields,
    message,
    level,
    timestamp: new Date().toISOString(),
  }
  try {
    console.log(JSON.stringify(entry))
    await send(entry)
  } catch {
    console.warn(`Not logged, the fields are not valid JSON: ${message}`)
  }
}

export const log = {
  debug: write('debug'),
  info: write('info'),
  warn: write('warn'),
  error: write('error'),
}
```

The page sends its `sessionId` in a header. In a request, don't wait for the
log:

```ts
// After the middleware that finds the signed-in user
app.use((req, res, next) => {
  const id = req.get('x-session-id') ?? ''
  const sessionId = /^[0-9a-f]{32}$/.test(id) ? id : undefined
  session.run({ sessionId, userName: req.user?.userName }, next)
})

app.post('/api/orders/:id/pay', async (req, res) => {
  await pay(req.params.id)
  log.info('Order paid', { orderId: req.params.id })
  res.sendStatus(204)
})
```

## Browser: React, Vue or plain TypeScript

The page sends its logs straight to VirtualLog, with its own `INGESTION` key.
The names of the variables are for Vite.

```ts
// client/log.ts
type Level = 'debug' | 'info' | 'warn' | 'error'
type Fields = Record<string, unknown>

const ENDPOINT = import.meta.env.VITE_VIRTUALLOG_ENDPOINT
const API_KEY = import.meta.env.VITE_VIRTUALLOG_API_KEY // public in the page

const KEY = 'log-session-id'
let sessionId = ''

// A browser can block sessionStorage. The id then lasts until the next reload.
export const getSessionId = (): string => {
  if (sessionId) return sessionId
  try {
    sessionId = sessionStorage.getItem(KEY) ?? ''
  } catch {}
  if (!sessionId) {
    sessionId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
    try {
      sessionStorage.setItem(KEY, sessionId)
    } catch {}
  }
  return sessionId
}

// Call it after sign-in, and without a name after sign-out
let userName: string | undefined
export const setUserName = (name?: string): void => {
  userName = name
}

const write = (level: Level) => (message: string, fields: Fields = {}): void => {
  const entry = {
    app: 'my-shop',
    module: 'client',
    sessionId: getSessionId(),
    userName,
    ...fields,
    message,
    level,
    timestamp: new Date().toISOString(),
  }
  console.log(message, entry)
  if (!ENDPOINT || !API_KEY) return
  try {
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': API_KEY },
      body: JSON.stringify(entry),
      keepalive: true, // also sends when the page closes
    })
      .then(async (res) => {
        // 207 means that VirtualLog refused the log and says why
        if (res.status !== 201) {
          console.warn(`VirtualLog answered ${res.status}: ${await res.text()}`)
        }
      })
      .catch(() => {})
  } catch {
    console.warn(`Not logged, the fields are not valid JSON: ${message}`)
  }
}

export const log = {
  debug: write('debug'),
  info: write('info'),
  warn: write('warn'),
  error: write('error'),
}
```

Send the `sessionId` to the application's own server, and log when it fails or
doesn't answer:

```ts
// client/request.ts
import { getSessionId, log } from './log'

export const request = async (path: string, init: RequestInit = {}) => {
  const method = init.method ?? 'GET'
  const headers = new Headers(init.headers)
  headers.set('x-session-id', getSessionId())
  let res: Response
  try {
    res = await fetch(path, { ...init, headers })
  } catch (err) {
    // A request that the page itself cancelled is not a failure
    if (!init.signal?.aborted || init.signal.reason?.name === 'TimeoutError') {
      log.error('Server not reachable', { method, path, errorMessage: String(err) })
    }
    throw err
  }
  if (!res.ok) log.error('Request failed', { method, path, status: res.status })
  return res
}
```

## Through the server

Only when the browsers can't reach VirtualLog, or when the key must stay private.
The logs written while the server is down are lost. In `client/log.ts`, send
each log to a route of the application, here `/api/logs`, with the header
`x-session-id` and without the key. The server passes it on:

```ts
const LEVELS = ['debug', 'info', 'warn', 'error']

app.post('/api/logs', express.json({ limit: '32kb' }), (req, res) => {
  // Without `id`: a log with the same id replaces the stored one
  const { id, ...entry } = req.body ?? {}
  if (typeof entry.message !== 'string' || !LEVELS.includes(entry.level)) {
    return res.sendStatus(400)
  }
  // Last, so that the page can't choose them
  void send({ ...entry, ...session.getStore(), app: 'my-shop', module: 'client' })
  res.sendStatus(204)
})
```

Put it after the middleware that sets the session. If the server logs every
request, leave `/api/logs` out, or each log from the browser adds another one.
If anyone can call this route, also limit how many requests one address can
send.

## A process, with its duration

One log at the end, also when it fails.

```ts
const startedAt = performance.now()
const duration = () => Math.round(performance.now() - startedAt)

try {
  const rows = await runImport()
  await log.info('Import finished', { module: 'import', duration: duration(), rows })
} catch (err) {
  await log.error('Import failed', {
    module: 'import',
    duration: duration(),
    errorMessage: err instanceof Error ? err.message : String(err),
  })
  throw err
}
```

`await` matters in a script or a Lambda function: without it, the process can
end before the log is sent.

## Python

```python
import os
import time
from datetime import datetime, timezone

import requests

ENDPOINT = os.environ.get("VIRTUALLOG_ENDPOINT")
API_KEY = os.environ.get("VIRTUALLOG_API_KEY")


def log(level, message, **fields):
    entry = {
        "app": "my-shop",
        "module": "import",
        **fields,
        "level": level,
        "message": message,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    print(entry)
    if not ENDPOINT or not API_KEY:
        return
    try:
        res = requests.post(
            ENDPOINT, json=entry, headers={"x-api-key": API_KEY}, timeout=5
        )
        # 207 means that VirtualLog refused the log and says why
        if res.status_code != 201:
            print(f"VirtualLog answered {res.status_code}: {res.text}")
    except TypeError:
        print(f"Not logged, the fields are not valid JSON: {message}")
    except requests.RequestException:
        print("VirtualLog could not be reached")


started_at = time.monotonic()
rows = run_import()
log(
    "info",
    "Import finished",
    duration=round((time.monotonic() - started_at) * 1000),
    rows=rows,
)
```

This call waits for the answer. In a web server, use the logger that the
application already has, with a handler that sends from another thread.
