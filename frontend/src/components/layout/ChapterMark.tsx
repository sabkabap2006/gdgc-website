

export default function ChapterMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 48 32" fill="none" strokeWidth="7" strokeLinecap="round">
      <path d="M17 6 5 16" stroke="#ea4335" /><path d="m5 16 12 10" stroke="#4285f4" />
      <path d="m31 6 12 10" stroke="#34a853" /><path d="M43 16 31 26" stroke="#fbbc04" />
    </svg>
  )
}
