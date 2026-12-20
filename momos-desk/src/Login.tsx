import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowRight, ChartNoAxesCombined, Eye, EyeOff, History, LockKeyhole, ShoppingCart, UserRound, Waves, Zap } from 'lucide-react'
import { hasOperatorSession, operatorService, rememberedSessionKey } from './operatorService'
import type { Operator } from './operatorService'
import brandMark from './assets/momosdesk-mark.png'
import './Login.css'

const features = [
  { label: 'Orders', Icon: ShoppingCart },
  { label: 'Dashboard', Icon: ChartNoAxesCombined },
  { label: 'History', Icon: History },
  { label: 'Fast & Simple', Icon: Zap },
]

export default function OperatorGate({ children }: { children: (signOut: () => void) => ReactNode }) {
  const [operator, setOperator] = useState<Operator | null>()
  const [signedIn, setSignedIn] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    operatorService.load().then((state) => {
      if (!active) return
      setOperator(state.operator)
      setSignedIn(state.signedIn)
    }).catch((error: unknown) => {
      if (active) setLoadError(error instanceof Error ? error.message : 'Account storage is unavailable.')
    })
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    if (!operator || !signedIn) return
    const checkSession = () => {
      if (!hasOperatorSession(operator.id)) setSignedIn(false)
    }
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === rememberedSessionKey) checkSession()
    }
    const timer = window.setInterval(checkSession, 60_000)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', checkSession)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', checkSession)
    }
  }, [operator, signedIn])

  if (signedIn) return children(() => {
    operatorService.signOut()
    setSignedIn(false)
  })

  return (
    <div className="login-screen">
      <div className="login-layout">
        <div className="login-hero">
          <p className="login-wordmark">House of<br /><span>Flavour</span></p>
        </div>
        <main className="login-main">
          <div className="login-card">
            <div className="login-brand">
              <div className="login-mark" aria-hidden="true"><Waves className="login-steam" /><img src={brandMark} alt="" width="72" height="72" /></div>
              <strong>MomosDesk</strong>
              <p>Food Stall Order Manager</p>
            </div>
            {loadError ? <div className="login-content">
              <h1>Sign in</h1>
              <p className="error" role="alert">{loadError}</p>
              <button className="secondary" onClick={() => { setLoadError(''); setAttempt((current) => current + 1) }}>Try again</button>
            </div> : operator === undefined ? <div className="login-content"><h1>Sign in</h1><p role="status">Loading your account…</p></div> :
              <LoginForm key={operator?.id ?? 'setup'} operator={operator} onSignIn={(account) => {
                setOperator(account)
                setSignedIn(true)
              }} onAccountCreatedElsewhere={setOperator} />}
          </div>
        </main>
        <ul className="login-features" aria-label="MomosDesk features">
          {features.map(({ label, Icon }) => <li key={label}><Icon size={26} aria-hidden="true" /><span>{label}</span></li>)}
        </ul>
      </div>
    </div>
  )
}

interface FormProps {
  operator: Operator | null
  onSignIn: (operator: Operator) => void
  onAccountCreatedElsewhere: (operator: Operator) => void
}

function LoginForm({ operator, onSignIn, onAccountCreatedElsewhere }: FormProps) {
  const [username, setUsername] = useState(operator?.username ?? '')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const passwordHelp = useRef<HTMLDialogElement>(null)
  const setup = !operator

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    setError('')
    if (!username.trim()) {
      setError('Enter a username.')
      return
    }
    if (setup && confirmation !== password) {
      setError('The passwords do not match.')
      return
    }

    inFlight.current = true
    setBusy(true)
    try {
      const account = setup ? await operatorService.setup(username, password) : await operatorService.signIn(username, password, remember)
      if (!account) {
        setError('Incorrect username or password.')
        return
      }
      onSignIn(account)
    } catch (error) {
      if (setup && error instanceof DOMException && error.name === 'ConstraintError') {
        const existing = await operatorService.load().catch(() => null)
        if (existing?.operator) {
          onAccountCreatedElsewhere(existing.operator)
          return
        }
      }
      setError(setup ? 'Could not create your account. Check browser storage and try again.' : 'Could not sign in. Check browser storage and try again.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <div className="login-content">
      <h1>{setup ? 'Set up your account' : 'Welcome Back'}</h1>
      <p>{setup ? 'Create an operator account for this browser.' : 'Log in to manage your orders, sales and reports.'}</p>
      <form className="login-form" onSubmit={(event) => void submit(event)} aria-busy={busy}>
        <label className="field login-field">
          <span className="sr-only">Username</span>
          <span className="login-input"><UserRound size={22} aria-hidden="true" /><input value={username} onChange={(event) => setUsername(event.target.value)} required disabled={busy} maxLength={64} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Username" /></span>
        </label>
        <div className="field login-field">
          <label className="sr-only" htmlFor="operator-password">Password</label>
          <div className="login-input with-toggle">
            <LockKeyhole size={22} aria-hidden="true" />
            <input id="operator-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required disabled={busy} minLength={setup ? 15 : undefined} maxLength={128} autoComplete={setup ? 'new-password' : 'current-password'} placeholder="Password" aria-describedby={setup ? 'password-hint' : undefined} />
            <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} disabled={busy}>{showPassword ? <Eye size={22} /> : <EyeOff size={22} />}</button>
          </div>
          {setup && <small id="password-hint">Use at least 15 characters.</small>}
        </div>
        {setup && <label className="field login-field">
          <span className="sr-only">Confirm password</span>
          <span className="login-input"><LockKeyhole size={22} aria-hidden="true" /><input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required disabled={busy} maxLength={128} autoComplete="new-password" placeholder="Confirm password" /></span>
        </label>}
        {!setup && <div className="login-options">
          <label className="login-remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} disabled={busy} />Remember me</label>
          <button className="login-help" type="button" onClick={() => passwordHelp.current?.showModal()}>Forgot Password?</button>
        </div>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary login-submit" type="submit" disabled={busy}>{busy ? (setup ? 'Creating account…' : 'Signing in…') : (setup ? 'Create account' : 'Login')}<ArrowRight size={24} aria-hidden="true" /></button>
      </form>
      {!setup && <dialog className="login-help-dialog" ref={passwordHelp} aria-labelledby="password-help-title">
        <h2 id="password-help-title">Forgot your password?</h2>
        <p>There is no reset for this browser’s local operator account. If you saved the password, look for this site in your browser’s password manager.</p>
        <button className="secondary" type="button" onClick={() => passwordHelp.current?.close()}>Back to login</button>
      </dialog>}
    </div>
  )
}
