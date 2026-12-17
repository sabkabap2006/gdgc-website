import { useMemo, useState } from 'react'
import {
  ApiError,
  authApi,
  type AdminMemberListResponse,
  type AdminProfile,
  type MemberProfile,
  type MemberStatus,
} from '../../api/auth'
import { frame, meta, panel, subtle } from '../../layout'

const statusStyles: Record<MemberStatus, string> = {
  active: 'border-campus-green/50 bg-campus-green/15 text-campus-green',
  pending: 'border-campus-yellow/60 bg-campus-yellow/15 text-campus-accent',
  inactive: 'border-campus-red/50 bg-campus-red/15 text-campus-red',
}

function escapeCsv(value: string): string {
  const safe = value.replace(/"/g, '""')
  return `"${safe}"`
}

export default function AdminDashboard({
  token,
  admin,
  data,
  loading,
  error,
  onRefresh,
  onMemberUpdated,
  onLogout,
  onBack,
}: {
  token: string
  admin: AdminProfile
  data: AdminMemberListResponse | null
  loading: boolean
  error: string | null
  onRefresh: () => void
  onMemberUpdated: (member: MemberProfile) => void
  onLogout: () => void
  onBack: () => void
}) {
  const [search, setSearch] = useState('')
  const [trackFilter, setTrackFilter] = useState('all')
  const [yearFilter, setYearFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [updatingUid, setUpdatingUid] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const members = data?.members ?? []

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return members.filter((member) => {
      if (trackFilter !== 'all' && member.track !== trackFilter) return false
      if (yearFilter !== 'all' && member.year !== yearFilter) return false
      if (statusFilter !== 'all' && member.status !== statusFilter) return false
      if (!query) return true
      return [
        member.full_name,
        member.email,
        member.student_id,
        member.department,
        member.phone,
        member.track,
        member.motivation,
      ].some((field) => field.toLowerCase().includes(query))
    })
  }, [members, search, trackFilter, yearFilter, statusFilter])

  const topTrack = useMemo(() => {
    const entries = Object.entries(data?.stats.by_track ?? {})
    if (entries.length === 0) return '—'
    entries.sort((a, b) => b[1] - a[1])
    return `${entries[0][0]} (${entries[0][1]})`
  }, [data])

  async function handleStatusChange(uid: string, nextStatus: MemberStatus) {
    setActionError(null)
    setUpdatingUid(uid)
    try {
      const updated = await authApi.updateMemberStatus(token, uid, nextStatus)
      onMemberUpdated(updated)
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Unable to update member status.')
    } finally {
      setUpdatingUid(null)
    }
  }

  function exportCsv() {
    const headers = [
      'Full Name',
      'Email',
      'Phone',
      'Student ID',
      'Department',
      'Year',
      'Track',
      'Profile URL',
      'Motivation',
      'Status',
      'Registered At',
    ]
    const rows = filtered.map((m) =>
      [
        m.full_name,
        m.email,
        m.phone,
        m.student_id,
        m.department,
        m.year,
        m.track,
        m.profile_url,
        m.motivation,
        m.status,
        m.created_at,
      ]
        .map(escapeCsv)
        .join(','),
    )
    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `gdgc-msit-members-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section aria-labelledby="admin-dashboard-title" className={`${frame} py-8 md:py-12`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold text-campus-link underline-offset-4 hover:underline"
          >
            ← Back to chapter site
          </button>
          <p className={`${meta} font-bold text-campus-accent`}>RESTRICTED ADMIN CONSOLE</p>
          <h1 id="admin-dashboard-title" className="mt-1 font-arcade text-3xl font-bold tracking-[-.05em] md:text-5xl">
            Member Directory
          </h1>
          <p className={`mt-2 break-words text-sm ${subtle}`}>
            Signed in as <span className="break-all font-bold text-campus-ink">{admin.email}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-11 cursor-pointer rounded-full border border-campus-line bg-campus-card px-4 text-sm font-bold hover:bg-campus-hover disabled:opacity-60"
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="min-h-11 cursor-pointer rounded-full border border-campus-line bg-campus-card px-4 text-sm font-bold hover:bg-campus-hover disabled:opacity-50"
          >
            Export CSV ({filtered.length})
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-11 cursor-pointer rounded-full border border-campus-red/50 bg-campus-red/15 px-4 text-sm font-bold text-campus-red hover:bg-campus-red/25"
          >
            Sign out
          </button>
        </div>
      </div>

      <dl className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className={`${panel} min-w-0 border-t-4 p-4 sm:p-5`} style={{ borderTopColor: '#4282f2' }}>
          <dt className={`text-xs font-bold sm:text-sm ${subtle}`}>Registered Members</dt>
          <dd className="mt-2 font-arcade text-2xl font-bold sm:text-3xl">{data?.total ?? 0}</dd>
        </div>
        <div className={`${panel} min-w-0 border-t-4 p-4 sm:p-5`} style={{ borderTopColor: '#35a653' }}>
          <dt className={`text-xs font-bold sm:text-sm ${subtle}`}>Active Members</dt>
          <dd className="mt-2 font-arcade text-2xl font-bold sm:text-3xl">{data?.stats.by_status.active ?? 0}</dd>
        </div>
        <div className={`${panel} min-w-0 border-t-4 p-4 sm:p-5`} style={{ borderTopColor: '#f9ba08' }}>
          <dt className={`text-xs font-bold sm:text-sm ${subtle}`}>Top Track</dt>
          <dd className="mt-2 break-words text-sm font-extrabold sm:text-lg">{topTrack}</dd>
        </div>
        <div className={`${panel} min-w-0 border-t-4 p-4 sm:p-5`} style={{ borderTopColor: '#e84336' }}>
          <dt className={`text-xs font-bold sm:text-sm ${subtle}`}>Departments</dt>
          <dd className="mt-2 font-arcade text-2xl font-bold sm:text-3xl">
            {Object.keys(data?.stats.by_department ?? {}).length}
          </dd>
        </div>
      </dl>

      <div className={`${panel} p-4 md:p-6`}>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="min-w-0 sm:col-span-2 md:col-span-1">
            <label htmlFor="admin-search" className="sr-only">
              Search members
            </label>
            <input
              id="admin-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, student ID, department…"
              className="min-h-11 w-full min-w-0 rounded-xl border border-campus-line bg-campus px-3.5 text-sm text-campus-ink placeholder:text-campus-muted/70"
            />
          </div>
          <select
            aria-label="Filter by track"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-campus-line bg-campus px-3 text-sm font-semibold text-campus-ink"
          >
            <option value="all">All tracks</option>
            <option value="Web & Cloud">Web &amp; Cloud</option>
            <option value="AI & Machine Learning">AI &amp; Machine Learning</option>
            <option value="Design & Content">Design &amp; Content</option>
            <option value="Open Source">Open Source</option>
            <option value="Mobile & App Dev">Mobile &amp; App Dev</option>
          </select>
          <select
            aria-label="Filter by year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-campus-line bg-campus px-3 text-sm font-semibold text-campus-ink"
          >
            <option value="all">All years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-campus-line bg-campus px-3 text-sm font-semibold text-campus-ink sm:col-span-2 md:col-span-1"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {(error || actionError) && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-campus-red/60 bg-campus-red/15 px-4 py-3 text-sm font-semibold text-campus-red"
          >
            {error || actionError}
          </div>
        )}

        {loading && !data ? (
          <p className={`py-10 text-center text-sm font-semibold ${subtle}`}>Loading registered members…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-campus-line py-12 text-center">
            <p className="text-base font-bold">
              {members.length === 0 ? 'No members registered yet.' : 'No members match your current filters.'}
            </p>
            <p className={`mt-1 text-sm ${subtle}`}>
              {members.length === 0
                ? 'New student registrations will appear here automatically.'
                : 'Try clearing the search query or filters.'}
            </p>
          </div>
        ) : (
          <>
          <ul className="space-y-3 md:hidden">
            {filtered.map((member) => (
              <li key={member.uid} className="space-y-3 rounded-xl border border-campus-line bg-campus p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-extrabold text-campus-ink">{member.full_name}</p>
                    <p className={`break-all text-xs ${subtle}`}>{member.email}</p>
                  </div>
                  <select
                    aria-label={`Status for ${member.full_name}`}
                    value={member.status}
                    disabled={updatingUid === member.uid}
                    onChange={(e) => handleStatusChange(member.uid, e.target.value as MemberStatus)}
                    className={`min-h-9 shrink-0 rounded-full border px-2.5 text-xs font-bold ${statusStyles[member.status]}`}
                  >
                    <option value="active">active</option>
                    <option value="pending">pending</option>
                    <option value="inactive">inactive</option>
                  </select>
                </div>
                <dl className="grid grid-cols-2 gap-2.5 border-t border-campus-line/60 pt-3 text-xs">
                  <div>
                    <dt className={`font-bold uppercase ${subtle}`}>Student ID</dt>
                    <dd className="mt-0.5 font-mono font-bold text-campus-link">{member.student_id}</dd>
                  </div>
                  <div>
                    <dt className={`font-bold uppercase ${subtle}`}>Dept &amp; Year</dt>
                    <dd className="mt-0.5 font-semibold">{member.department} · {member.year}</dd>
                  </div>
                  <div>
                    <dt className={`font-bold uppercase ${subtle}`}>Phone</dt>
                    <dd className="mt-0.5 font-mono">{member.phone}</dd>
                  </div>
                  <div>
                    <dt className={`font-bold uppercase ${subtle}`}>Joined</dt>
                    <dd className={`mt-0.5 font-mono ${subtle}`}>
                      {new Date(member.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-campus-line/60 pt-3">
                  <span className="inline-block rounded-full border border-campus-line bg-campus-card px-2.5 py-1 text-xs font-bold">
                    {member.track}
                  </span>
                  {member.profile_url && (
                    <a
                      href={member.profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-campus-link underline-offset-4 hover:underline"
                    >
                      Profile link ↗
                    </a>
                  )}
                </div>
                {member.motivation && (
                  <p className={`break-words text-xs leading-relaxed ${subtle}`}>{member.motivation}</p>
                )}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[920px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-campus-line font-mono text-xs uppercase tracking-wider text-campus-muted">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Student ID &amp; Dept</th>
                  <th className="py-3 pr-4">Track</th>
                  <th className="py-3 pr-4">Contact</th>
                  <th className="py-3 pr-4">Motivation &amp; Links</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-campus-line/60">
                {filtered.map((member) => (
                  <tr key={member.uid} className="align-top hover:bg-campus/40">
                    <td className="py-3.5 pr-4">
                      <p className="font-extrabold text-campus-ink">{member.full_name}</p>
                      <p className={`text-xs ${subtle}`}>{member.email}</p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-mono text-xs font-bold text-campus-link">{member.student_id}</p>
                      <p className="mt-0.5 text-xs font-semibold">
                        {member.department} · {member.year}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="inline-block rounded-full border border-campus-line bg-campus px-2.5 py-1 text-xs font-bold">
                        {member.track}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs">{member.phone}</td>
                    <td className="max-w-xs py-3.5 pr-4">
                      {member.motivation ? (
                        <p className={`text-xs leading-relaxed ${subtle}`}>{member.motivation}</p>
                      ) : (
                        <span className={`text-xs ${subtle}`}>No note provided</span>
                      )}
                      {member.profile_url && (
                        <a
                          href={member.profile_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-block text-xs font-bold text-campus-link underline-offset-4 hover:underline"
                        >
                          Profile link ↗
                        </a>
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      <select
                        aria-label={`Status for ${member.full_name}`}
                        value={member.status}
                        disabled={updatingUid === member.uid}
                        onChange={(e) => handleStatusChange(member.uid, e.target.value as MemberStatus)}
                        className={`min-h-9 rounded-full border px-2.5 text-xs font-bold ${statusStyles[member.status]}`}
                      >
                        <option value="active">active</option>
                        <option value="pending">pending</option>
                        <option value="inactive">inactive</option>
                      </select>
                    </td>
                    <td className={`py-3.5 font-mono text-xs whitespace-nowrap ${subtle}`}>
                      {new Date(member.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </section>
  )
}
