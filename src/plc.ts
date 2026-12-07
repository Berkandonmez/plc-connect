export const PLC_ADDRESS = '192.168.1.166'

export type ConnectionResult = {
  status: 'online' | 'error'
  message: string
}

export function validateAddress(address: string): string | null {
  if (address === '') {
    return 'Enter a PLC IP address.'
  }

  const parts = address.split('.')
  const isValid =
    parts.length === 4 &&
    parts.every(
      (part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255,
    )

  if (!isValid) {
    return 'Invalid IPv4 address. Use four numbers from 0 to 255.'
  }

  return null
}

export function connectToPlc(address: string): ConnectionResult {
  if (address === PLC_ADDRESS) {
    return { status: 'online', message: `Online · ${address}` }
  }

  return {
    status: 'error',
    message: `Connection failed. No simulated PLC at ${address}.`,
  }
}

export function inspectPackage(inspected: number, measuredAt: number) {
  // A repeatable demo fault makes both inspection outcomes easy to try.
  const rejected = Math.floor(inspected / 5)
  return {
    inspected,
    accepted: inspected - rejected,
    rejected,
    printDefect: inspected % 5 === 0,
    measuredAt,
  }
}
