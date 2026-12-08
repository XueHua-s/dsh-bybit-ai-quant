import {
  BYBIT_OAUTH_TIMEOUT_MS,
  bybitAccountId,
  bybitSecret,
  exchangeBybitCode,
  listBybitAccounts,
  openBybitAuthorization,
  readBybitAccount,
  type OAuthEnvironment,
} from './bybit-oauth-protocol.js'

type Notice = { message: string; url?: string }
type AccountPrompt = {
  kind: 'select'
  message: string
  options: readonly { id: string; label: string }[]
  signal?: AbortSignal
}
type SecretPrompt = { kind: 'secret'; message: string; signal: AbortSignal }
type Grant = {
  kind: 'grant'
  payload: { version: 1; env: OAuthEnvironment; uid: string; apiKey: string; apiSecret: string }
}
type Interaction = {
  notify(notice: Notice): void
  prompt(prompt: AccountPrompt | SecretPrompt): Promise<string>
}

type Session = Interaction & {
  method: string
  signal: AbortSignal
  commit(record: Grant): Promise<void>
}

export const BYBIT_LOCAL_OAUTH_METHOD = 'oauth_local'

/** Structural subset of the installed DSH services. The Bundle keeps no runtime dependency on DSH packages. */
export type BybitAuthorizationService = {
  registerFlow(flow: {
    key: string
    label: string
    methods: readonly [{ id: string; label: string }, ...{ id: string; label: string }[]]
    run(session: Session): Promise<void>
  }): () => void
  begin(options: {
    key: string
    method: string
    interaction: Interaction
    signal: AbortSignal
  }): Promise<{ status: 'authorized' | 'cancelled' }>
}

export type BybitCredentialRecords = { readRecord?(key: string): Promise<unknown> }

export function bybitAuthorizationKey(env: OAuthEnvironment): string {
  return `bybit-quant/bybit-${env}`
}

function object(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** Resolve the complete authorized pair together. An invalid record must not switch accounts by falling back. */
export async function readManagedBybitAccount(
  store: BybitCredentialRecords | undefined,
  env: OAuthEnvironment | 'demo',
) {
  if (env === 'demo' || typeof store?.readRecord !== 'function') return undefined
  const record = await store.readRecord(bybitAuthorizationKey(env))
  if (record === undefined) return undefined
  const grant = object(record)
  const payload = object(grant?.payload)
  const uid = bybitAccountId(payload?.uid)
  if (
    grant?.kind !== 'grant' ||
    payload?.version !== 1 ||
    payload.env !== env ||
    uid === null ||
    !bybitSecret(payload.apiKey) ||
    !bybitSecret(payload.apiSecret)
  ) {
    throw new Error('Invalid DSH-managed Bybit authorization')
  }
  return { uid, apiKey: payload.apiKey, apiSecret: payload.apiSecret }
}

async function receiveAccessToken(session: Session, env: OAuthEnvironment, signal: AbortSignal): Promise<string> {
  const attempt = await openBybitAuthorization(env, signal)
  const manual = new AbortController()
  try {
    session.notify({ message: 'Continue in your browser to authorize Bybit.', url: attempt.url })
    const callback = attempt.code.then((code) => ({ code }))
    const result =
      session.method === BYBIT_LOCAL_OAUTH_METHOD
        ? await Promise.race([
            callback,
            Promise.resolve()
              .then(() =>
                session.prompt({
                  kind: 'secret',
                  message: 'If Bybit displays an access token, enter it in Settings.',
                  signal: AbortSignal.any([signal, manual.signal]),
                }),
              )
              .then((token) => ({ token })),
          ])
        : await callback
    manual.abort()
    signal.throwIfAborted()
    const token =
      'token' in result
        ? result.token
        : (await exchangeBybitCode(env, result.code, attempt.verifier, signal)).access_token
    if (!bybitSecret(token, 4096)) throw new Error('Bybit OAuth did not return a valid access token')
    return token
  } finally {
    manual.abort()
    attempt.close()
  }
}

export function registerBybitAuthorization(service: BybitAuthorizationService, env: OAuthEnvironment): () => void {
  return service.registerFlow({
    key: bybitAuthorizationKey(env),
    label: env === 'testnet' ? 'Bybit Testnet AI sub-account' : 'Bybit Mainnet AI sub-account',
    methods: [
      { id: 'oauth', label: 'Continue with Bybit' },
      { id: BYBIT_LOCAL_OAUTH_METHOD, label: 'Continue with Bybit in local Settings' },
    ],
    async run(session) {
      const signal = AbortSignal.any([session.signal, AbortSignal.timeout(BYBIT_OAUTH_TIMEOUT_MS)])
      const token = await receiveAccessToken(session, env, signal)
      const accounts = await listBybitAccounts(env, token, signal)
      if (accounts.length === 0) throw new Error('No existing Bybit AI sub-account for this environment')
      const uid = await session.prompt({
        kind: 'select',
        message: 'Select an existing Bybit AI sub-account by UID.',
        options: accounts.map(({ sub_member_id: id }) => ({ id, label: `UID ${id}` })),
        signal,
      })
      signal.throwIfAborted()
      if (!accounts.some((account) => account.sub_member_id === uid)) {
        throw new Error('Select a Bybit account offered by this authorization')
      }
      const account = await readBybitAccount(env, token, { uid }, signal)
      signal.throwIfAborted()
      await session.commit({ kind: 'grant', payload: { version: 1, env, ...account } })
    },
  })
}
