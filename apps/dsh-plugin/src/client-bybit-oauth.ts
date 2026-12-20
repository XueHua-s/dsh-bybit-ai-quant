import type * as React from 'react'
import type { Translate } from './client-types.js'
import {
  BYBIT_CONNECT_PATH,
  BYBIT_OAUTH_ACTION_HEADER,
  BYBIT_OAUTH_ACTION_PATH,
  BYBIT_OAUTH_PANEL_PATH,
  BYBIT_OWNER_LINK_CODE,
} from './bybit-oauth-panel-contract.ts'
import type {
  BybitAuthorizationAction,
  BybitAuthorizationAttempt,
  BybitAuthorizationStatus,
} from './bybit-oauth-panel-contract.ts'

type Environment = 'testnet' | 'live'
type OAuthRuntime = Pick<typeof React, 'createElement' | 'useEffect' | 'useState'>
type Connection = { connected: boolean; accountId: string | null }
const attemptUnavailable = new Error('bybit_oauth_attempt_unavailable')
const TOKEN_INPUT_ID = 'bq-bybit-access-token'
const accountIdPattern = /^\d{1,24}$/u

async function oauthRequest<T>(query: string, signal?: AbortSignal, action?: BybitAuthorizationAction): Promise<T> {
  const timeout = AbortSignal.timeout(6_000)
  const path =
    action === undefined
      ? `${BYBIT_OAUTH_PANEL_PATH}${query}`
      : action.action === 'link_owner'
        ? BYBIT_OAUTH_ACTION_PATH
        : BYBIT_CONNECT_PATH
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    signal: signal === undefined ? timeout : AbortSignal.any([signal, timeout]),
    ...(action === undefined
      ? { headers: { accept: 'application/json' } }
      : {
          method: 'POST',
          body: JSON.stringify(action),
          headers: { accept: 'application/json', 'content-type': 'application/json', [BYBIT_OAUTH_ACTION_HEADER]: '1' },
        }),
  })
  if (!response.ok) {
    if ([401, 403, 404].includes(response.status)) throw attemptUnavailable
    throw new Error('bybit_oauth_unavailable')
  }
  return (await response.json()) as T
}

function authorizationLink(value: string, env: Environment): string | null {
  try {
    const target = new URL(value)
    const origin = env === 'testnet' ? 'https://testnet.bybit.com' : 'https://www.bybit.com'
    return target.origin === origin && target.pathname === '/oauth' && !target.username && !target.password
      ? target.href
      : null
  } catch {
    return null
  }
}

/** Do not present an account choice or accept an update belonging to a different attempt. */
function usableAttempt(value: BybitAuthorizationAttempt, expected?: string): boolean {
  if (
    typeof value?.attempt !== 'string' ||
    !/^[a-zA-Z0-9_-]{32}$/u.test(value.attempt) ||
    (expected !== undefined && value.attempt !== expected)
  )
    return false
  if (value.stage === 'select_account')
    return (
      Array.isArray(value.accounts) &&
      value.accounts.length > 0 &&
      value.accounts.length <= 5 &&
      value.accounts.every(
        (account) =>
          typeof account?.id === 'string' &&
          accountIdPattern.test(account.id) &&
          typeof account.label === 'string' &&
          account.label.trim() !== '' &&
          account.label.length <= 80,
      )
    )
  return [
    'open_browser',
    'enter_token',
    'waiting',
    'authorizing',
    'cancelling',
    'authorized',
    'cancelled',
    'failed',
  ].includes(value.stage)
}

export function bybitOAuthSettings(react: OAuthRuntime) {
  const h = react.createElement
  return function BybitOAuthSettings({
    env,
    t,
    onAuthorized,
  }: {
    env: Environment
    t: Translate
    onAuthorized: () => void
  }) {
    const [connection, setConnection] = react.useState<Connection | 'unavailable' | null>(null)
    const [read, requestRead] = react.useState(0)
    const [attempt, setAttempt] = react.useState<BybitAuthorizationAttempt | null>(null)
    const [pending] = react.useState<{ controller: AbortController | null }>(() => ({ controller: null }))
    const [busy, setBusy] = react.useState(false)
    const [failed, setFailed] = react.useState(false)
    const [linkResult, setLinkResult] = react.useState<'linked' | 'failed' | null>(null)
    const id = attempt?.attempt
    const stage = attempt?.stage
    const running = stage !== undefined && !['authorized', 'cancelled', 'failed'].includes(stage)

    function refreshConnection() {
      // A new grant may point to a different sub-account. Hide the old UID until the Host confirms it.
      setConnection(null)
      requestRead((value) => value + 1)
    }

    function updateAttempt(value: BybitAuthorizationAttempt, expected?: string) {
      if (!usableAttempt(value, expected)) throw attemptUnavailable
      setAttempt(value)
      if (value.stage === 'authorized') {
        setFailed(false)
        refreshConnection()
        onAuthorized()
      }
    }

    react.useEffect(() => {
      const controller = new AbortController()
      void oauthRequest<BybitAuthorizationStatus>('', controller.signal)
        .then((status) => {
          if (controller.signal.aborted) return
          if (typeof status.connected !== 'boolean') throw new Error('invalid_oauth_status')
          const accountId =
            status.connected && typeof status.accountId === 'string' && accountIdPattern.test(status.accountId)
              ? status.accountId
              : null
          setConnection({ connected: status.connected, accountId })
        })
        .catch(() => {
          if (!controller.signal.aborted) setConnection('unavailable')
        })
      return () => controller.abort()
    }, [env, read])

    react.useEffect(() => () => pending.controller?.abort(), [pending])

    react.useEffect(() => {
      if (id === undefined) return
      // The host also expires abandoned attempts if the view has already closed.
      return () => {
        void oauthRequest('', undefined, { action: 'cancel', attempt: id }).catch(() => undefined)
      }
    }, [id])

    react.useEffect(() => {
      if (id === undefined || !running || busy) return
      const controller = new AbortController()
      let timer: ReturnType<typeof setTimeout> | undefined
      async function poll() {
        try {
          const update = await oauthRequest<BybitAuthorizationAttempt>(
            `?attempt=${encodeURIComponent(id ?? '')}`,
            controller.signal,
          )
          if (controller.signal.aborted || pending.controller !== null) return
          updateAttempt(update, id)
          if (['authorized', 'cancelled', 'failed'].includes(update.stage)) return
        } catch (error) {
          if (controller.signal.aborted) return
          if (error === attemptUnavailable) {
            setAttempt(null)
            setFailed(true)
            return
          }
        }
        timer = setTimeout(poll, 850)
      }
      timer = setTimeout(poll, 300)
      return () => {
        controller.abort()
        clearTimeout(timer)
      }
    }, [id, running, busy])

    if (connection === null || connection === 'unavailable')
      return h(
        'div',
        { className: 'bq-account-table bq-oauth' },
        h('p', { role: 'status' }, t(connection === null ? 'settingsOAuthChecking' : 'settingsOAuthUnavailable')),
        connection === 'unavailable' || read > 0
          ? h(
              'button',
              {
                type: 'button',
                className: 'bq-button',
                disabled: connection === null,
                'aria-busy': connection === null,
                onClick: refreshConnection,
              },
              t('settingsOAuthRetry'),
            )
          : null,
      )
    const { connected, accountId } = connection
    async function send(action: BybitAuthorizationAction) {
      // Reserve the action synchronously, before React has committed the disabled buttons.
      if (busy || pending.controller !== null) return
      const controller = new AbortController()
      pending.controller = controller
      setBusy(true)
      setFailed(false)
      setLinkResult(null)
      try {
        if (action.action === 'link_owner') {
          const result = await oauthRequest<{ linked: boolean }>('', controller.signal, action)
          if (!controller.signal.aborted) setLinkResult(result.linked === true ? 'linked' : 'failed')
        } else {
          const value = await oauthRequest<BybitAuthorizationAttempt>('', controller.signal, action)
          if (!controller.signal.aborted) updateAttempt(value, action.action === 'begin' ? undefined : action.attempt)
        }
      } catch {
        if (controller.signal.aborted) return
        if (action.action === 'link_owner') setLinkResult('failed')
        else setFailed(true)
      } finally {
        pending.controller = null
        if (!controller.signal.aborted) setBusy(false)
      }
    }
    function linkOwner(event: React.FormEvent<HTMLFormElement>) {
      event.preventDefault()
      if (busy || running) return
      const form = event.currentTarget
      const value = new FormData(form).get('link-code')
      form.reset()
      const code = typeof value === 'string' ? value.trim() : ''
      if (!BYBIT_OWNER_LINK_CODE.test(code)) {
        setLinkResult('failed')
        return
      }
      void send({ action: 'link_owner', code })
    }

    function manualForm(attemptId: string, kind: 'code' | 'token') {
      const isCode = kind === 'code'
      const inputId = isCode ? 'bq-bybit-authorization-code' : TOKEN_INPUT_ID
      return h(
        'form',
        {
          key: attemptId + kind,
          className: 'bq-research-form',
          method: 'post',
          onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            if (busy) return
            const form = event.currentTarget
            const input = form.elements.namedItem(inputId)
            const value = input && 'value' in input && typeof input.value === 'string' ? input.value.trim() : ''
            form.reset()
            if (value.length === 0) {
              setFailed(true)
              return
            }
            void send(
              isCode
                ? { action: 'submit_code', attempt: attemptId, code: value }
                : { action: 'submit_token', attempt: attemptId, token: value },
            )
          },
        },
        h(
          'label',
          { className: 'bq-field' },
          h('span', { className: 'bq-label' }, t(isCode ? 'settingsOAuthCode' : 'settingsOAuthToken')),
          h('input', {
            id: inputId,
            className: 'bq-input',
            type: 'password',
            autoComplete: 'off',
            autoCapitalize: 'none',
            spellCheck: false,
            maxLength: isCode ? 2048 : 4096,
            required: true,
            disabled: busy,
          }),
        ),
        h(
          'button',
          { className: 'bq-button', type: 'submit', disabled: busy },
          t(isCode ? 'settingsOAuthCodeSubmit' : 'settingsOAuthTokenSubmit'),
        ),
      )
    }

    const href =
      attempt?.stage === 'open_browser' || attempt?.stage === 'enter_token' ? authorizationLink(attempt.url, env) : null
    function feedback(): string | null {
      if (busy) return t('settingsOAuthWorking')
      if (attempt?.stage === 'failed') {
        if (attempt.reason === 'code_exchange') return t('settingsOAuthExchangeFailed')
        if (attempt.reason === 'account_list') return t('settingsOAuthListFailed')
        return t('settingsOAuthFailed')
      }
      if (failed || ((stage === 'open_browser' || stage === 'enter_token') && href === null))
        return t('settingsOAuthFailed')
      if (!running && connected) return t('settingsOAuthConnected')
      if (stage === 'waiting' || stage === 'authorizing' || stage === 'cancelling') return t('settingsOAuthWorking')
      return null
    }
    const message = feedback()
    return h(
      'div',
      { className: 'bq-account-table bq-oauth' },
      !running
        ? h(
            'button',
            {
              className: 'bq-button',
              type: 'button',
              disabled: busy,
              onClick: () => void send({ action: 'begin', requestId: globalThis.crypto.randomUUID() }),
            },
            t(connected ? 'settingsOAuthReconnect' : 'settingsOAuthConnect'),
          )
        : null,
      href === null
        ? null
        : h(
            'a',
            { className: 'bq-button', href, target: '_blank', rel: 'noopener noreferrer' },
            t('settingsOAuthOpen'),
          ),
      attempt?.stage === 'enter_token' && href !== null
        ? h(
            'div',
            { key: attempt.attempt },
            h('p', null, t('settingsOAuthManualHelp')),
            manualForm(attempt.attempt, 'code'),
            h(
              'details',
              null,
              h('summary', null, t('settingsOAuthExistingToken')),
              manualForm(attempt.attempt, 'token'),
            ),
          )
        : null,
      attempt?.stage === 'select_account'
        ? h(
            'div',
            null,
            h('p', null, t('settingsOAuthSelect')),
            h(
              'div',
              { className: 'bq-oauth-actions' },
              attempt.accounts.map((account) =>
                h(
                  'button',
                  {
                    className: 'bq-button',
                    type: 'button',
                    key: account.id,
                    disabled: busy,
                    onClick: () => void send({ action: 'select', attempt: attempt.attempt, id: account.id }),
                  },
                  account.label,
                ),
              ),
            ),
          )
        : null,
      running && id !== undefined
        ? h(
            'button',
            {
              className: 'bq-button',
              type: 'button',
              disabled: busy || stage === 'cancelling',
              onClick: () => void send({ action: 'cancel', attempt: id }),
            },
            t('settingsOAuthCancel'),
          )
        : null,
      message === null ? null : h('p', { role: 'status' }, message),
      connected && accountId !== null && !running
        ? h(
            'details',
            { className: 'bq-account-table' },
            h('summary', null, t(env === 'live' ? 'settingsOAuthLinkMainnetOwner' : 'settingsOAuthLinkOwner')),
            h('p', null, `${t('settingsOAuthSelectedAccount')} · ${accountId}`),
            h('p', null, t(env === 'live' ? 'settingsOAuthLinkMainnetInstructions' : 'settingsOAuthLinkInstructions')),
            h(
              'form',
              { method: 'post', className: 'bq-research-form', onSubmit: linkOwner },
              h(
                'label',
                { className: 'bq-field' },
                h('span', { className: 'bq-label' }, t('settingsOAuthLinkCode')),
                h('input', {
                  name: 'link-code',
                  className: 'bq-input',
                  type: 'password',
                  autoComplete: 'off',
                  autoCapitalize: 'none',
                  spellCheck: false,
                  maxLength: 65,
                  required: true,
                  disabled: busy,
                }),
              ),
              h('button', { className: 'bq-button', type: 'submit', disabled: busy }, t('settingsOAuthLinkSubmit')),
            ),
            linkResult === null
              ? null
              : h(
                  'p',
                  { role: 'status' },
                  t(
                    linkResult === 'linked'
                      ? env === 'live'
                        ? 'settingsOAuthMainnetLinked'
                        : 'settingsOAuthLinked'
                      : 'settingsOAuthLinkFailed',
                  ),
                ),
          )
        : null,
    )
  }
}
