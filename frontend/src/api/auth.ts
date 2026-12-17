export type YearOption = '1st Year' | '2nd Year' | '3rd Year' | '4th Year'
export type TrackOption =
  | 'Web & Cloud'
  | 'AI & Machine Learning'
  | 'Design & Content'
  | 'Open Source'
  | 'Mobile & App Dev'
export type MemberStatus = 'active' | 'pending' | 'inactive'

export interface MemberRegisterPayload {
  full_name: string
  email: string
  password: string
  phone: string
  student_id: string
  department: string
  year: YearOption
  track: TrackOption
  profile_url: string
  motivation: string
}

export interface MemberProfile {
  uid: string
  full_name: string
  email: string
  phone: string
  student_id: string
  department: string
  year: YearOption
  track: TrackOption
  profile_url: string
  motivation: string
  role: 'member'
  status: MemberStatus
  created_at: string
}

export interface AdminProfile {
  uid: string
  email: string
  full_name: string
  role: 'admin'
}

export interface AuthResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
  role: 'member' | 'admin'
  user: MemberProfile | AdminProfile
}

export interface AdminMemberStats {
  total: number
  by_track: Record<string, number>
  by_year: Record<string, number>
  by_department: Record<string, number>
  by_status: Record<string, number>
}

export interface AdminMemberListResponse {
  total: number
  members: MemberProfile[]
  stats: AdminMemberStats
}

export interface StoredSession {
  token: string
  role: 'member' | 'admin'
  user: MemberProfile | AdminProfile
}

const SESSION_KEY = 'gdgc-auth-session'
const API_BASE =
  ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL)?.replace(
    /\/$/,
    '',
  ) ?? ''

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function formatErrorDetail(detail: unknown, fallback: string): string {
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === 'object' && item !== null && 'msg' in item) {
          const loc = Array.isArray((item as { loc?: unknown[] }).loc)
            ? (item as { loc: unknown[] }).loc.slice(1).join('.')
            : ''
          return loc ? `${loc}: ${String((item as { msg: unknown }).msg)}` : String((item as { msg: unknown }).msg)
        }
        return String(item)
      })
      .join(' · ')
  }
  return fallback
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, 'Unable to connect to the server right now. Please try again shortly.')
  }

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const detail = data && typeof data === 'object' && 'detail' in data ? (data as { detail: unknown }).detail : null
    throw new ApiError(response.status, formatErrorDetail(detail, `Request failed (${response.status})`))
  }

  if (data === null) {
    throw new ApiError(response.status, 'Received an unexpected non-JSON response from the server.')
  }

  return data as T
}

export function loadStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredSession
    if (!parsed?.token || !parsed?.role || !parsed?.user) return null
    return parsed
  } catch {
    return null
  }
}

export function saveStoredSession(session: StoredSession | null): void {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  } catch {
    // Ignore storage quota / private mode restrictions.
  }
}

export const authApi = {
  registerMember: (payload: MemberRegisterPayload) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginMember: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getMemberMe: (token: string) => request<MemberProfile>('/api/auth/me', {}, token),
  loginAdmin: (email: string, password: string) =>
    request<AuthResponse>('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getAdminMe: (token: string) => request<AdminProfile>('/api/admin/me', {}, token),
  listMembers: (token: string) => request<AdminMemberListResponse>('/api/admin/members', {}, token),
  updateMemberStatus: (token: string, uid: string, status: MemberStatus) =>
    request<MemberProfile>(
      `/api/admin/members/${encodeURIComponent(uid)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token,
    ),
}
