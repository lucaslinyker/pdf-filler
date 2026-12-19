/** Informação fixa da ficha: aparece no PDF, mas não é editável. */
export function FixedValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <p className="mt-1 py-2 text-sm text-slate-900">{value}</p>
    </div>
  )
}
