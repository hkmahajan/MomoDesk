import { transact } from './database'

const accountKey = 'operator'
const sessionKey = 'momosdesk.operator'
export const rememberedSessionKey = 'momosdesk.remembered-operator'
const rememberDuration = 7 * 24 * 60 * 60 * 1000
const iterations = 600_000

interface Account {
  id: string
  username: string
  salt: Uint8Array<ArrayBuffer>
  verifier: Uint8Array<ArrayBuffer>
  iterations: number
}

export type Operator = Pick<Account, 'id' | 'username'>

const readAccount = () => transact<Account | undefined>('accounts', 'readonly', (store, result) => {
  const request = store.get(accountKey)
  request.onsuccess = () => result(request.result)
})

const toOperator = ({ id, username }: Account): Operator => ({ id, username })

export function hasOperatorSession(id: string) {
  if (sessionStorage.getItem(sessionKey) === id) return true
  const [rememberedId, expires] = localStorage.getItem(rememberedSessionKey)?.split(':') ?? []
  return rememberedId === id && Number(expires) > Date.now()
}

async function deriveVerifier(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256)
  return new Uint8Array(bits)
}

export const operatorService = {
  async load() {
    if (!globalThis.crypto?.subtle) throw new Error('Open MomosDesk on localhost or over HTTPS to sign in.')
    const account = await readAccount()
    if (!account) return { operator: null, signedIn: false }
    return { operator: toOperator(account), signedIn: hasOperatorSession(account.id) }
  },

  async setup(username: string, password: string) {
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const verifier = await deriveVerifier(password, salt, iterations)
    const account: Account = { id: crypto.randomUUID(), username: username.trim(), salt, verifier, iterations }
    await transact<void>('accounts', 'readwrite', (store, result) => {
      const request = store.add(account, accountKey)
      request.onsuccess = () => result(undefined)
    })
    sessionStorage.setItem(sessionKey, account.id)
    return toOperator(account)
  },

  async signIn(username: string, password: string, remember: boolean) {
    const account = await readAccount()
    if (!account) return null
    const verifier = await deriveVerifier(password, account.salt, account.iterations)
    let difference = 0
    for (let index = 0; index < verifier.length; index++) difference |= verifier[index] ^ account.verifier[index]
    if (difference || account.username.toLowerCase() !== username.trim().toLowerCase()) return null
    if (remember) {
      localStorage.setItem(rememberedSessionKey, `${account.id}:${Date.now() + rememberDuration}`)
      sessionStorage.removeItem(sessionKey)
    } else {
      sessionStorage.setItem(sessionKey, account.id)
    }
    return toOperator(account)
  },

  signOut() {
    sessionStorage.removeItem(sessionKey)
    localStorage.removeItem(rememberedSessionKey)
  },
}
