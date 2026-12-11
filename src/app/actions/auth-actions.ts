'use server'
import 'server-only'
import type { Route } from 'next'
import { AuthError } from 'next-auth'
import { redirect, unstable_rethrow } from 'next/navigation'
import { signIn, signOut, TooManySignInAttempts } from '@/infrastructure/auth/auth'
import { container } from '@/infrastructure/di/container'
import { currentClientIp } from '@/infrastructure/http/client-ip'
import {
  INVALID_CREDENTIALS_MESSAGE,
  REGISTER_ERRORS,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '@/presentation/messages/auth-messages'
import {
  entriesOf,
  failed,
  failedAt,
  readEntries,
  textEntry,
  type FormState,
} from '@/presentation/forms/form-state'
import { safeRedirectTarget } from '@/presentation/security/safe-redirect'
import { loginSchema } from '@/presentation/schemas/login-schema'
import { registerSchema } from '@/presentation/schemas/register-schema'

const HOME_AFTER_SIGN_IN = '/dashboard'

// reason: les cases de consentement ne sont pas persistées - une case cochée vaut "on", absente
// sinon ; voir docs/legal/legal-register.md (preuve de consentement datée reportée, pas de
// migration de schéma pendant la cohabitation avec la base Supabase partagée du legacy).
const REGISTER_FORM = {
  schema: registerSchema,
  entries: entriesOf(registerSchema),
  echoed: ['firstName', 'lastName', 'email'],
}
const LOGIN_FORM = { schema: loginSchema, entries: entriesOf(loginSchema), echoed: ['email'] }

export async function registerAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = readEntries(formData, REGISTER_FORM)
  if (!parsed.ok) return parsed.state
  const { values } = parsed
  if (!(await isRegistrationAllowed())) return failed(TOO_MANY_ATTEMPTS_MESSAGE, values)

  const result = await container.registerUser().execute({
    email: parsed.data.email,
    password: parsed.data.password,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
  })
  if (!result.ok) return failedAt(REGISTER_ERRORS[result.error.kind], values)

  await signInAfterRegistration(parsed.data.email, parsed.data.password)
  redirect(destinationAfterSignIn(formData))
}

export async function loginAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = readEntries(formData, LOGIN_FORM)
  if (!parsed.ok) return parsed.state
  const { values } = parsed

  try {
    await signInWithPassword(parsed.data.email, parsed.data.password)
  } catch (error) {
    if (error instanceof TooManySignInAttempts) return failed(TOO_MANY_ATTEMPTS_MESSAGE, values)
    if (error instanceof AuthError) return failed(INVALID_CREDENTIALS_MESSAGE, values)
    throw error
  }
  redirect(destinationAfterSignIn(formData))
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: '/login' })
}

/**
 * Signs out, then offers to sign in again with another account and come back where the visitor
 * was — for a tree whose invitation went to a different address.
 */
export async function switchAccountAction(formData: FormData): Promise<void> {
  const target = safeRedirectTarget(textEntry(formData, 'redirect'))
  await signOut({ redirectTo: target ? `/login?redirect=${encodeURIComponent(target)}` : '/login' })
}

/**
 * Where a redirect from an invitation link sends the visitor back to, once signed in.
 * reason: this path comes from a query parameter, not from the app's own static routes, so it can
 * never be checked against the typed-routes registry the way a literal `href` is — `Route` here is
 * an intentional escape hatch, not a bypass of `safeRedirectTarget`'s own runtime validation.
 */
function destinationAfterSignIn(formData: FormData): Route {
  return (safeRedirectTarget(textEntry(formData, 'redirect')) ?? HOME_AFTER_SIGN_IN) as Route
}

async function isRegistrationAllowed(): Promise<boolean> {
  return container.allowsAttempt([{ policy: 'registerByIp', subject: await currentClientIp() }])
}

async function signInWithPassword(email: string, password: string): Promise<void> {
  await signIn('credentials', { email, password, redirect: false })
}

/**
 * The account exists at this point: whatever goes wrong here — a credentials refusal, a database
 * hiccup, anything — the user can still sign in from `/login` once it clears, rather than being
 * left on an unhandled Server Action error with no visible account creation.
 */
async function signInAfterRegistration(email: string, password: string): Promise<void> {
  try {
    await signInWithPassword(email, password)
  } catch (error) {
    unstable_rethrow(error)
    redirect('/login')
  }
}
