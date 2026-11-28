import type { ReactNode } from 'react'

export function PageHeading({
  eyebrow,
  title,
  description,
  aside,
}: {
  eyebrow: string
  title: string
  description: string
  aside?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
      <div className="max-w-2xl">
        <p className="mb-2 text-xs font-black tracking-[0.17em] text-[#df8d2d]">{eyebrow}</p>
        <h1 className="text-3xl font-black tracking-[-0.03em] text-[#173a2b] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-base leading-7 text-[#607567]">{description}</p>
      </div>
      {aside}
    </div>
  )
}
