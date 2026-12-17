export type ReviewRow = [label: string, value: string]

/** Lista "rótulo: valor" da revisão; campos vazios são omitidos. */
export function ReviewRows({ rows }: { rows: ReviewRow[] }) {
  const filled = rows.filter(([, v]) => v.trim() !== '')
  if (filled.length === 0) return <p className="text-sm text-slate-500">Nenhum campo preenchido nesta seção.</p>
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,13rem)_1fr]">
      {filled.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-xs font-medium text-slate-500 sm:pt-0.5">{label}</dt>
          <dd className="whitespace-pre-wrap break-words text-sm text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
