import { useEffect, useState, type FormEvent } from 'react'
import {
  connectToPlc,
  PLC_ADDRESS,
  validateAddress,
  inspectPackage,
  type ConnectionResult,
} from './plc'
import './App.css'

type ConnectionState =
  | { status: 'idle' }
  | { status: 'connecting'; address: string }
  | { status: 'online'; address: string; startedAt: number }
  | { status: 'lost'; address: string }
  | { status: 'error'; message: string }

type Attempt = {
  id: number
  address: string
  time: string
  status: ConnectionResult['status']
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return (
    String(minutes).padStart(2, '0') +
    ':' +
    String(remainingSeconds).padStart(2, '0')
  )
}

function SessionDuration({ startedAt }: { startedAt: number }) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [startedAt])

  return <p className="hint">Session time · {formatDuration(seconds)}</p>
}

export default function App() {
  const [ip, setIp] = useState('')
  const [connection, setConnection] = useState<ConnectionState>({
    status: 'idle',
  })
  const [history, setHistory] = useState<Attempt[]>([])

  const [sample, setSample] = useState<ReturnType<typeof inspectPackage> | null>(null)
  const isConnecting = connection.status === 'connecting'
  const isOnline = connection.status === 'online'

  useEffect(() => {
    if (!isOnline) return

    const timer = window.setInterval(() => {
      const now = Date.now()
      setSample(previous => inspectPackage((previous?.inspected ?? 0) + 1, now))
    }, 2000)

    return () => window.clearInterval(timer)
  }, [isOnline])

  async function handleConnect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isConnecting || isOnline) return

    const address = connection.status === 'lost' ? connection.address : ip.trim()
    const validationError = validateAddress(address)

    if (validationError) {
      setConnection({ status: 'error', message: validationError })
      return
    }

    setConnection({ status: 'connecting', address })
    await new Promise<void>((resolve) => window.setTimeout(resolve, 600))

    const result = connectToPlc(address)
    const finishedAt = Date.now()
    const time = new Date(finishedAt).toLocaleTimeString()

    if (result.status === 'online') {
      setSample(previous => inspectPackage((previous?.inspected ?? 0) + 1, finishedAt))
      setConnection({ status: 'online', address, startedAt: finishedAt })
    } else {
      setConnection({ status: 'error', message: result.message })
    }

    setHistory((previous) => {
      const attempt: Attempt = {
        id: (previous[0]?.id ?? 0) + 1,
        address,
        time,
        status: result.status,
      }

      return [attempt, ...previous].slice(0, 5)
    })
  }

  function getStatusMessage() {
    switch (connection.status) {
      case 'idle':
        return 'Not connected'
      case 'connecting':
        return `Connecting to ${connection.address}…`
      case 'online':
        return `Online · ${connection.address}`
      case 'lost':
        return `Connection lost · ${connection.address}`
      case 'error':
        return connection.message
    }
  }

  return (
    <main className="page">
      <section className="panel" aria-labelledby="page-title">
        <header>
          <h1 id="page-title">PLC Connect</h1>
          <p className="description">
            Connect to a simulated controller using its IPv4 address.
          </p>
        </header>

        <form onSubmit={handleConnect}>
          <label htmlFor="plc-ip">PLC IP address</label>

          <div className="controls">
            <input
              id="plc-ip"
              type="text"
              placeholder={PLC_ADDRESS}
              value={ip}
              disabled={isConnecting || isOnline}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="address-hint"
              onChange={(event) => {
                setIp(event.target.value)
                setConnection({ status: 'idle' })
              }}
            />

            {isOnline ? (
              <button
                key="disconnect"
                type="button"
                onClick={() => setConnection({ status: 'idle' })}
              >
                Disconnect
              </button>
            ) : (
              <button key="connect" type="submit" disabled={isConnecting}>
                {isConnecting ? 'Connecting…' : connection.status === 'lost' ? 'Retry' : 'Connect'}
              </button>
            )}
          </div>

          <p id="address-hint" className="hint">
            Simulated PLC address: <code>{PLC_ADDRESS}</code>
          </p>
        </form>

        <div className="status" data-state={connection.status} role="status">
          <span className="indicator" aria-hidden="true" />
          <span>{getStatusMessage()}</span>
        </div>

        {connection.status === 'online' && (
          <SessionDuration startedAt={connection.startedAt} />
        )}

        {sample && (isOnline || connection.status === 'lost') && (
          <section className="telemetry" aria-label="Simulated packaging inspection">
            <h2>Packaging inspection <small>Simulated</small></h2>
            <dl className="pack-counts">
              <div><dt>Inspected</dt><dd>{sample.inspected}</dd></div>
              <div><dt>Accepted</dt><dd>{sample.accepted}</dd></div>
              <div><dt>Rejected</dt><dd>{sample.rejected}</dd></div>
            </dl>
            <p>Pack #{sample.inspected} · {sample.printDefect ? 'Rejected — print defect' : 'Accepted — print OK'}</p>
            <p>{isOnline ? 'Live' : 'Last known value'} · Last inspection at{' '}
              <time dateTime={new Date(sample.measuredAt).toISOString()}>
                {new Date(sample.measuredAt).toLocaleTimeString()}
              </time>
            </p>
            {connection.status === 'online' && (
              <button
                type="button"
                className="history-action"
                onClick={() => setConnection({ status: 'lost', address: connection.address })}
              >
                Simulate connection loss
              </button>
            )}
          </section>
        )}

        {history.length > 0 && (
          <section className="history" aria-labelledby="history-title">
            <div className="history-header">
              <h2 id="history-title">Recent attempts</h2>

              <button
                type="button"
                className="history-action"
                aria-label="Clear all attempts"
                title="Clear all attempts"
                onClick={() => setHistory([])}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"
                  strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                </svg>
              </button>
            </div>

            <ul>
              {history.map((attempt) => (
                <li key={attempt.id}>
                  <code>{attempt.address}</code>

                  <span data-result={attempt.status}>
                    {attempt.status === 'online' ? 'Online' : 'Failed'}
                  </span>

                  <span className="attempt-time">{attempt.time}</span>

                  <button
                    type="button"
                    className="history-action"
                    aria-label={`Delete attempt ${attempt.id} for ${attempt.address}`}
                    onClick={() =>
                      setHistory((previous) =>
                        previous.filter((item) => item.id !== attempt.id),
                      )
                    }
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </main>
  )
}
