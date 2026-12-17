import { useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  authApi,
  loadStoredSession,
  saveStoredSession,
  type AdminMemberListResponse,
  type AdminProfile,
  type MemberProfile,
  type MemberRegisterPayload,
  type StoredSession,
  type TrackOption,
  type YearOption,
} from '../../api/auth'
import { chapter } from '../../chapter'
import { frame, meta, panel, subtle } from '../../layout'
import AdminDashboard from './AdminDashboard'

export type PortalTab = 'register' | 'member-login' | 'admin-login'

const departments = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE', 'AI & ML', 'Data Science', 'Other']
const years: YearOption[] = ['1st Year', '2nd Year', '3rd Year', '4th Year']
const tracks: TrackOption[] = [
  'Web & Cloud',
  'AI & Machine Learning',
  'Design & Content',
  'Open Source',
  'Mobile & App Dev',
]

const initialRegisterForm: MemberRegisterPayload = {
  full_name: '',
  email: '',
  password: '',
  phone: '',
  student_id: '',
  department: 'CSE',
  year: '2nd Year',
  track: 'Web & Cloud',
  profile_url: '',
  motivation: '',
}

const inputClass =
  'min-h-11 w-full min-w-0 max-w-full rounded-xl border border-campus-line bg-campus px-3.5 text-sm text-campus-ink placeholder:text-campus-muted/70'

export default function PortalView({
  initialTab,
  onBack,
}: {
  initialTab: PortalTab
  onBack: () => void
}) {
  const [tab, setTab] = useState<PortalTab>(initialTab)
  const [session, setSession] = useState<StoredSession | null>(() => loadStoredSession())

  const [registerForm, setRegisterForm] = useState<MemberRegisterPayload>(initialRegisterForm)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [adminData, setAdminData] = useState<AdminMemberListResponse | null>(null)
  const [adminLoading, setAdminLoading] = useState(false)
  const [adminError, setAdminError] = useState<string | null>(null)

  useEffect(() => {
    setTab(initialTab)
    setError(null)
    setNotice(null)
  }, [initialTab])

  useEffect(() => {
    if (!session) return
    let active = true
    if (session.role === 'member') {
      authApi
        .getMemberMe(session.token)
        .then((user) => {
          if (!active) return
          const next = { ...session, user }
          setSession(next)
          saveStoredSession(next)
        })
        .catch(() => {
          if (!active) return
          setSession(null)
          saveStoredSession(null)
        })
    } else if (session.role === 'admin') {
      loadAdminMembers(session.token)
    }
    return () => {
      active = false
    }
  }, [session?.token, session?.role])

  async function loadAdminMembers(token: string) {
    setAdminLoading(true)
    setAdminError(null)
    try {
      const response = await authApi.listMembers(token)
      setAdminData(response)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setSession(null)
        saveStoredSession(null)
        setError(err.message)
      } else {
        setAdminError(err instanceof ApiError ? err.message : 'Unable to load member directory.')
      }
    } finally {
      setAdminLoading(false)
    }
  }

  function persistAuth(response: { access_token: string; role: 'member' | 'admin'; user: MemberProfile | AdminProfile }) {
    const next: StoredSession = {
      token: response.access_token,
      role: response.role,
      user: response.user,
    }
    setSession(next)
    saveStoredSession(next)
  }

  async function handleRegister(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      const response = await authApi.registerMember(registerForm)
      persistAuth(response)
      setRegisterForm(initialRegisterForm)
      setNotice('Welcome to GDGC MSIT! Your membership profile has been saved.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleMemberLogin(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      const response = await authApi.loginMember(loginEmail, loginPassword)
      persistAuth(response)
      setLoginPassword('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAdminLogin(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      const response = await authApi.loginAdmin(adminEmail, adminPassword)
      persistAuth(response)
      setAdminPassword('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Admin sign-in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleLogout() {
    setSession(null)
    setAdminData(null)
    setAdminError(null)
    setNotice(null)
    setError(null)
    saveStoredSession(null)
  }

  if (session?.role === 'admin' && tab === 'admin-login') {
    return (
      <AdminDashboard
        token={session.token}
        admin={session.user as AdminProfile}
        data={adminData}
        loading={adminLoading}
        error={adminError}
        onRefresh={() => loadAdminMembers(session.token)}
        onMemberUpdated={(updated) => {
          setAdminData((prev) =>
            prev
              ? {
                  ...prev,
                  members: prev.members.map((m) => (m.uid === updated.uid ? updated : m)),
                }
              : prev,
          )
        }}
        onLogout={handleLogout}
        onBack={onBack}
      />
    )
  }

  if (session?.role === 'member' && tab !== 'admin-login') {
    const member = session.user as MemberProfile
    return (
      <section aria-labelledby="member-pass-title" className={`${frame} py-8 md:py-12`}>
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold text-campus-link underline-offset-4 hover:underline"
        >
          ← Back to chapter site
        </button>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className={`${panel} min-w-0 border-t-4 p-5 sm:p-6 md:p-8`} style={{ borderTopColor: '#35a653' }}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className={`${meta} font-bold text-campus-accent`}>GDGC MSIT MEMBER PASS</p>
                <h1 id="member-pass-title" className="mt-1 break-words font-arcade text-3xl font-bold tracking-[-.05em] md:text-4xl">
                  {member.full_name}
                </h1>
                <p className={`mt-1 break-all text-sm ${subtle}`}>{member.email}</p>
              </div>
              <span className="rounded-full border border-campus-green/50 bg-campus-green/15 px-3 py-1 text-xs font-extrabold uppercase text-campus-green">
                {member.status} member
              </span>
            </div>

            {notice && (
              <div className="mt-4 rounded-xl border border-campus-green/50 bg-campus-green/15 px-4 py-3 text-sm font-semibold text-campus-green">
                {notice}
              </div>
            )}

            <dl className="mt-6 grid gap-4 border-t border-campus-line pt-6 sm:grid-cols-2">
              <div>
                <dt className={`text-xs font-bold uppercase ${subtle}`}>Student ID / Roll No.</dt>
                <dd className="mt-1 font-mono text-sm font-bold text-campus-link">{member.student_id}</dd>
              </div>
              <div>
                <dt className={`text-xs font-bold uppercase ${subtle}`}>Department &amp; Year</dt>
                <dd className="mt-1 text-sm font-bold">
                  {member.department} · {member.year}
                </dd>
              </div>
              <div>
                <dt className={`text-xs font-bold uppercase ${subtle}`}>Primary Track</dt>
                <dd className="mt-1 text-sm font-bold">{member.track}</dd>
              </div>
              <div>
                <dt className={`text-xs font-bold uppercase ${subtle}`}>Phone / WhatsApp</dt>
                <dd className="mt-1 font-mono text-sm font-bold">{member.phone}</dd>
              </div>
              {member.profile_url && (
                <div className="sm:col-span-2">
                  <dt className={`text-xs font-bold uppercase ${subtle}`}>Portfolio / GitHub / LinkedIn</dt>
                  <dd className="mt-1">
                    <a
                      href={member.profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all text-sm font-bold text-campus-link underline-offset-4 hover:underline"
                    >
                      {member.profile_url} ↗
                    </a>
                  </dd>
                </div>
              )}
              {member.motivation && (
                <div className="sm:col-span-2">
                  <dt className={`text-xs font-bold uppercase ${subtle}`}>Why you joined</dt>
                  <dd className={`mt-1 break-words text-sm leading-relaxed ${subtle}`}>{member.motivation}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-campus-line pt-5">
              <a
                href={chapter}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-campus-solid px-4 text-sm font-extrabold text-campus-on-solid hover:underline"
              >
                Official GDG Chapter Page ↗
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-11 cursor-pointer rounded-full border border-campus-line bg-campus px-4 text-sm font-bold hover:bg-campus-hover"
              >
                Sign out
              </button>
            </div>
          </div>

          <aside className={`${panel} flex flex-col justify-between p-6`}>
            <div>
              <p className={`${meta} font-bold text-campus-accent`}>ACCESS LEVEL</p>
              <h2 className="mt-2 font-arcade text-2xl font-bold">Member Account</h2>
              <p className={`mt-2 text-sm leading-relaxed ${subtle}`}>
                Your registration is saved in the GDGC MSIT member directory. You can sign back in any time with your
                email and password.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('admin-login')}
              className="mt-6 min-h-11 cursor-pointer rounded-full border border-campus-line bg-campus px-4 text-sm font-bold hover:bg-campus-hover"
            >
              Switch to Admin Login →
            </button>
          </aside>
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="portal-title" className={`${frame} py-8 md:py-12`}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold text-campus-link underline-offset-4 hover:underline"
          >
            ← Back to chapter site
          </button>
          <p className={`${meta} font-bold text-campus-accent`}>CHAPTER ACCESS PORTAL</p>
          <h1 id="portal-title" className="mt-1 font-arcade text-3xl font-bold tracking-[-.05em] md:text-5xl">
            {tab === 'admin-login' ? 'Admin Portal' : tab === 'member-login' ? 'Member Sign In' : 'Join GDGC MSIT'}
          </h1>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Portal mode">
        {[
          { id: 'register' as const, label: 'Join as a Member' },
          { id: 'member-login' as const, label: 'Member Login' },
          { id: 'admin-login' as const, label: 'Admin Login (Restricted)' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id)
              setError(null)
              setNotice(null)
            }}
            className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-extrabold transition-colors sm:px-5 ${
              tab === item.id
                ? 'border-campus-line bg-campus-solid text-campus-on-solid'
                : 'border-campus-line bg-campus-card text-campus-ink hover:bg-campus-hover'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className={`${panel} min-w-0 p-4 sm:p-6 md:p-8`}>
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-campus-red/60 bg-campus-red/15 px-4 py-3 text-sm font-semibold text-campus-red"
            >
              {error}
            </div>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="reg-name" className="mb-1.5 block text-sm font-bold">
                  Full Name *
                </label>
                <input
                  id="reg-name"
                  required
                  minLength={2}
                  value={registerForm.full_name}
                  onChange={(e) => setRegisterForm({ ...registerForm, full_name: e.target.value })}
                  placeholder="Aarav Sen"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1.5 block text-sm font-bold">
                  Email Address *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  placeholder="aarav@msit.edu.in"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-1.5 block text-sm font-bold">
                  Password * (min 8 chars)
                </label>
                <div className="flex gap-2">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    placeholder="Create a password"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="min-h-11 shrink-0 cursor-pointer rounded-xl border border-campus-line bg-campus px-3 text-xs font-bold hover:bg-campus-hover"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-bold">
                  Phone / WhatsApp *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={registerForm.phone}
                  onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-student-id" className="mb-1.5 block text-sm font-bold">
                  MSIT Student ID / Roll No. *
                </label>
                <input
                  id="reg-student-id"
                  required
                  minLength={3}
                  value={registerForm.student_id}
                  onChange={(e) => setRegisterForm({ ...registerForm, student_id: e.target.value })}
                  placeholder="MSIT-CSE-2024-042"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-dept" className="mb-1.5 block text-sm font-bold">
                  Department / Branch *
                </label>
                <select
                  id="reg-dept"
                  value={registerForm.department}
                  onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                  className={inputClass}
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-year" className="mb-1.5 block text-sm font-bold">
                  Year of Study *
                </label>
                <select
                  id="reg-year"
                  value={registerForm.year}
                  onChange={(e) => setRegisterForm({ ...registerForm, year: e.target.value as YearOption })}
                  className={inputClass}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-track" className="mb-1.5 block text-sm font-bold">
                  Primary Track *
                </label>
                <select
                  id="reg-track"
                  value={registerForm.track}
                  onChange={(e) => setRegisterForm({ ...registerForm, track: e.target.value as TrackOption })}
                  className={inputClass}
                >
                  {tracks.map((track) => (
                    <option key={track} value={track}>
                      {track}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-url" className="mb-1.5 block text-sm font-bold">
                  GitHub / LinkedIn / Portfolio
                </label>
                <input
                  id="reg-url"
                  type="url"
                  value={registerForm.profile_url}
                  onChange={(e) => setRegisterForm({ ...registerForm, profile_url: e.target.value })}
                  placeholder="https://github.com/username"
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="reg-motivation" className="mb-1.5 block text-sm font-bold">
                  What would you like to learn or build at GDGC MSIT?
                </label>
                <textarea
                  id="reg-motivation"
                  rows={3}
                  maxLength={500}
                  value={registerForm.motivation}
                  onChange={(e) => setRegisterForm({ ...registerForm, motivation: e.target.value })}
                  placeholder="Share your interests, projects, or goals for this semester…"
                  className="w-full rounded-xl border border-campus-line bg-campus p-3.5 text-sm text-campus-ink placeholder:text-campus-muted/70"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-11 w-full cursor-pointer rounded-full bg-campus-solid px-5 py-2.5 text-center text-sm font-extrabold text-campus-on-solid hover:underline disabled:opacity-60 sm:w-auto sm:px-6"
                >
                  {submitting ? 'Creating membership…' : 'Complete Membership Registration'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('member-login')}
                  className="min-h-11 cursor-pointer text-sm font-bold text-campus-link underline-offset-4 hover:underline"
                >
                  Already registered? Sign in →
                </button>
              </div>
            </form>
          )}

          {tab === 'member-login' && (
            <form onSubmit={handleMemberLogin} className="grid gap-4">
              <div>
                <label htmlFor="member-email" className="mb-1.5 block text-sm font-bold">
                  Registered Email
                </label>
                <input
                  id="member-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@msit.edu.in"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="member-password" className="mb-1.5 block text-sm font-bold">
                  Password
                </label>
                <input
                  id="member-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-11 cursor-pointer rounded-full bg-campus-solid px-6 text-sm font-extrabold text-campus-on-solid hover:underline disabled:opacity-60"
                >
                  {submitting ? 'Signing in…' : 'Sign in as Member'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className="min-h-11 cursor-pointer text-sm font-bold text-campus-link underline-offset-4 hover:underline"
                >
                  New here? Join GDGC MSIT →
                </button>
              </div>
            </form>
          )}

          {tab === 'admin-login' && (
            <form onSubmit={handleAdminLogin} className="grid gap-4">
              <p className={`text-sm leading-relaxed ${subtle}`}>
                Restricted to authorized GDGC MSIT chapter leads. Standard member accounts cannot access the admin
                member directory.
              </p>
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-sm font-bold">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@gdgcmsit.dev"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-sm font-bold">
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className={inputClass}
                />
              </div>
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-11 cursor-pointer rounded-full bg-campus-solid px-6 text-sm font-extrabold text-campus-on-solid hover:underline disabled:opacity-60"
                >
                  {submitting ? 'Verifying admin access…' : 'Sign in to Admin Dashboard'}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className={`${panel} flex min-w-0 flex-col justify-between gap-6 p-5 sm:p-6`}>
          <div>
            <p className={`${meta} font-bold text-campus-accent`}>
              {tab === 'admin-login' ? 'RESTRICTED ACCESS' : 'MEMBERSHIP'}
            </p>
            <h2 className="mt-2 font-arcade text-2xl font-bold">
              {tab === 'admin-login' ? 'Admin Portal' : 'Why Register?'}
            </h2>
            {tab === 'admin-login' ? (
              <ul className={`mt-3 space-y-2.5 text-sm leading-relaxed ${subtle}`}>
                <li>• Restricted to authorized GDGC MSIT chapter administrators.</li>
                <li>• Standard member accounts cannot access the admin directory.</li>
                <li>• View, filter, update member status, and export records.</li>
              </ul>
            ) : (
              <ul className={`mt-3 space-y-2.5 text-sm leading-relaxed ${subtle}`}>
                <li>• Get matched with Web &amp; Cloud, AI/ML, Design, and Open Source study jams.</li>
                <li>• Keep your GDGC MSIT chapter profile and track preferences up to date.</li>
                <li>• Sign in anytime to view your GDGC MSIT member pass.</li>
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
