import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger'

// Nomes completos e literais: o Tailwind só gera classes que encontra escritas no código.
// Montar `btn-${variant}` faz as regras de index.css serem descartadas do CSS final.
const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`btn ${VARIANT_CLASS[variant]} ${className}`} {...props} />
}
