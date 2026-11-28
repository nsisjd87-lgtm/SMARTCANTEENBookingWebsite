import { useState } from 'react'
import { CalendarCheck, Clock3, MapPin, RotateCcw, TicketCheck, Trash2, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking } from '../app/booking-context'

export function MyBookingPage() {
  const navigate = useNavigate()
  const booking = useBooking()
  const [showCancel, setShowCancel] = useState(false)
  const hasBooking = booking.confirmed && booking.slot && booking.seat

  if (!hasBooking) {
    return (
      <AppShell backTo="/" showSteps={false}>
        <div className="mx-auto grid min-h-[65vh] max-w-xl place-items-center text-center">
          <div>
            <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#e8f2e8] text-[#145c3d]">
              <CalendarCheck size={36} />
            </span>
            <h1 className="mt-6 text-3xl font-black">ยังไม่มีรายการจอง</h1>
            <p className="mt-3 leading-7 text-[#6a7e70]">
              เริ่มเลือกรอบพักและที่นั่งที่ต้องการ ระบบจะแสดงรายละเอียดการจองของคุณที่หน้านี้
            </p>
            <ActionButton onClick={() => navigate('/')} className="mt-7">
              เริ่มจองที่นั่ง
            </ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="MY BOOKING"
        title="รายการจองของฉัน"
        description="ตรวจสอบรายละเอียด เวลา และตำแหน่งที่นั่งที่จองไว้ได้จากหน้านี้"
        aside={
          <span className="inline-flex items-center gap-2 rounded-full bg-[#dff0e2] px-4 py-2 text-sm font-black text-[#237044]">
            <span className="size-2 rounded-full bg-[#2a9154]" />
            ยืนยันแล้ว
          </span>
        }
      />

      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-[24px] border border-[#d9e4d7] bg-white shadow-[0_14px_45px_rgba(38,72,50,0.07)]">
          <div className="flex items-center justify-between bg-[#174e37] px-6 py-5 text-white">
            <div>
              <p className="text-xs font-bold text-[#bcd3c5]">หมายเลขการจอง</p>
              <p className="mt-1 text-xl font-black tracking-wide">{booking.bookingCode}</p>
            </div>
            <TicketCheck size={34} className="text-[#e5ad64]" />
          </div>
          <div className="p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                [UserRound, 'ผู้จอง', booking.student.name],
                [
                  CalendarCheck,
                  'ระดับชั้น',
                  `${booking.student.grade}/${booking.student.room} • ${booking.student.studentId}`,
                ],
                [Clock3, 'รอบและเวลา', `${booking.slot.round} • ${booking.slot.time}`],
                [
                  MapPin,
                  'โต๊ะและที่นั่ง',
                  booking.seat.zone === 'C'
                    ? `โซน C • ${booking.seat.seats
                        ?.map((item) => `${item.table} ${item.seat}`)
                        .join(', ')}`
                    : `โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table} • จองทั้งโต๊ะ`,
                ],
              ].map(([Icon, label, value]) => {
                const ItemIcon = Icon as typeof UserRound
                return (
                  <div key={label as string} className="rounded-2xl bg-[#f6f8f4] p-4">
                    <ItemIcon size={19} className="mb-3 text-[#df8d2d]" />
                    <p className="text-xs font-bold text-[#829087]">{label as string}</p>
                    <p className="mt-1 font-black text-[#294836]">{value as string}</p>
                  </div>
                )
              })}
            </div>
            <div className="mt-5 rounded-xl border border-[#f0dcc2] bg-[#fff8ee] px-4 py-3 text-sm leading-6 text-[#77532b]">
              กรุณามาถึงก่อนเวลา 5 นาที หากไม่มาใช้สิทธิ์ภายในช่วงเวลาที่กำหนด ระบบอาจคืนที่นั่งให้ผู้อื่น
            </div>
          </div>
        </section>

        <aside className="h-fit rounded-[24px] border border-[#d9e4d7] bg-white p-6">
          <h2 className="font-black">จัดการการจอง</h2>
          <p className="mt-2 text-sm leading-6 text-[#718477]">
            หากแผนเปลี่ยน คุณสามารถยกเลิกรายการนี้และเริ่มจองใหม่ได้
          </p>
          <button
            type="button"
            onClick={() => setShowCancel(true)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4c9c4] px-4 py-3 font-bold text-[#a04538] transition hover:bg-[#fff4f2]"
          >
            <Trash2 size={17} />
            ยกเลิกการจอง
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#547060] hover:bg-[#f4f7f2]"
          >
            <RotateCcw size={16} />
            กลับหน้าแรก
          </button>
        </aside>
      </div>

      {showCancel && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/45 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#fff0ed] text-[#ad493b]">
              <Trash2 size={23} />
            </span>
            <h2 className="mt-5 text-2xl font-black">ยืนยันการยกเลิก?</h2>
            <p className="mt-2 leading-7 text-[#6a7e70]">
              ที่นั่งของคุณจะถูกคืนเข้าสู่ระบบ และไม่สามารถเรียกคืนรายการเดิมได้
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowCancel(false)}
                className="rounded-xl border border-[#d9e3d6] px-4 py-3 font-bold"
              >
                เก็บรายการไว้
              </button>
              <button
                type="button"
                onClick={() => {
                  booking.cancelBooking()
                  setShowCancel(false)
                }}
                className="rounded-xl bg-[#a8483b] px-4 py-3 font-bold text-white"
              >
                ยืนยันการยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
