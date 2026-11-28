import { ArrowLeft, Check, UtensilsCrossed } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import type { ReactNode } from 'react'

const steps = [
  { path: '/select-time', label: 'เลือกรอบพัก' },
  { path: '/select-seat', label: 'เลือกที่นั่ง' },
  { path: '/confirmation', label: 'ยืนยันการจอง' },
]

export function AppShell({
  children,
  backTo,
  backLabel = 'ย้อนกลับ',
  showSteps = true,
}: {
  children: ReactNode
  backTo?: string
  backLabel?: string
  showSteps?: boolean
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const activeIndex = steps.findIndex((step) => step.path === location.pathname)

  return (
    <div className="min-h-screen bg-[#f4f7f1] text-[#173a2b]">
      <header className="border-b border-[#dce6d8] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#145c3d] text-white shadow-sm">
              <UtensilsCrossed size={20} strokeWidth={2.2} />
            </span>
            <span>
              <span className="block text-[10px] font-bold tracking-[0.2em] text-[#5f7d6c]">
                SCHOOL LUNCH
              </span>
              <span className="block text-lg font-black leading-none text-[#123b2a]">
                SMART CANTEEN
              </span>
            </span>
          </Link>
          <Link
            to="/my-booking"
            className="rounded-full border border-[#cbdccc] px-4 py-2 text-sm font-bold text-[#24533d] transition hover:border-[#145c3d] hover:bg-[#eef5ed]"
          >
            รายการจองของฉัน
          </Link>
        </div>
      </header>

      {showSteps && (
        <div className="border-b border-[#e0e9dd] bg-[#fbfcfa]">
          <div className="mx-auto flex max-w-3xl items-center px-5 py-4">
            {steps.map((step, index) => {
              const complete = activeIndex > index
              const active = activeIndex === index
              return (
                <div key={step.path} className="flex min-w-0 flex-1 items-center last:flex-none">
                  <div className="flex items-center gap-2">
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                        active || complete
                          ? 'bg-[#145c3d] text-white'
                          : 'border border-[#cdd9ca] bg-white text-[#789080]'
                      }`}
                    >
                      {complete ? <Check size={14} /> : index + 1}
                    </span>
                    <span
                      className={`hidden text-sm font-bold sm:block ${
                        active ? 'text-[#145c3d]' : 'text-[#789080]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <span
                      className={`mx-3 h-px flex-1 ${
                        complete ? 'bg-[#145c3d]' : 'bg-[#dbe4d8]'
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-8 sm:py-10">
        {backTo && (
          <button
            type="button"
            onClick={() => navigate(backTo)}
            className="mb-6 flex items-center gap-2 text-sm font-bold text-[#547060] transition hover:text-[#145c3d]"
          >
            <ArrowLeft size={17} />
            {backLabel}
          </button>
        )}
        {children}
      </main>
    </div>
  )
}
