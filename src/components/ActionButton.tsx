import { ArrowRight } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

export function ActionButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#145c3d] px-6 py-3.5 font-bold text-white shadow-[0_8px_24px_rgba(20,92,61,0.18)] transition hover:-translate-y-0.5 hover:bg-[#0f4b31] disabled:cursor-not-allowed disabled:bg-[#a9b9ae] disabled:shadow-none ${className}`}
      {...props}
    >
      {children}
      <ArrowRight size={18} />
    </button>
  )
}
