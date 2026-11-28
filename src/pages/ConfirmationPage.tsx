import { CalendarDays, Clock3, GraduationCap, MapPin, ShieldCheck, UserRound } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking } from '../app/booking-context'

export function ConfirmationPage() {
  const navigate = useNavigate()
  const booking = useBooking()
  if (!booking.slot || !booking.seat) return <Navigate to="/select-time" replace />

  const details = [
    [UserRound, 'ชื่อผู้จอง', booking.student.name || 'นักเรียน'],
    [
      GraduationCap,
      'ระดับชั้น',
      `${booking.student.grade}/${booking.student.room} • รหัส ${booking.student.studentId}`,
    ],
    [CalendarDays, 'รอบพัก', `${booking.slot.round} • ${booking.slot.grade}`],
    [Clock3, 'เวลาจอง', `${booking.slot.time} • ${booking.slot.group}`],
    [
      MapPin,
      'ตำแหน่ง',
      booking.seat.zone === 'C'
        ? `โซน C • โต๊ะ ${booking.seat.table}`
        : `โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table}`,
    ],
    [
      ShieldCheck,
      'ที่นั่ง',
      booking.seat.zone === 'C'
        ? booking.seat.seats
            ?.map((item) => `${item.table} ${item.seat}`)
            .join(', ') || 'ยังไม่ได้เลือก'
        : `จองทั้งโต๊ะ สำหรับ ${booking.seat.capacity} คน`,
    ],
  ]

  const confirm = () => {
    booking.confirmBooking()
    navigate('/my-booking')
  }

  return (
    <AppShell backTo="/select-seat">
      <PageHeading
        eyebrow="ขั้นตอนที่ 3 จาก 3"
        title="ตรวจสอบและยืนยันการจอง"
        description="โปรดตรวจสอบข้อมูลให้ถูกต้องก่อนกดยืนยัน ระบบจะบันทึกการจองทันที"
      />
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_340px]">
        <section className="overflow-hidden rounded-[24px] border border-[#d9e4d7] bg-white">
          <div className="border-b border-[#e5ebe2] px-6 py-5">
            <p className="text-sm font-bold text-[#df8d2d]">สรุปรายการจอง</p>
            <h2 className="mt-1 text-xl font-black">มื้อกลางวันวันนี้</h2>
          </div>
          <div className="grid sm:grid-cols-2">
            {details.map(([Icon, label, value]) => {
              const DetailIcon = Icon as typeof UserRound
              return (
                <div
                  key={label as string}
                  className="flex gap-4 border-b border-[#edf0eb] p-5 odd:sm:border-r"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eef5eb] text-[#145c3d]">
                    <DetailIcon size={19} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#819087]">{label as string}</p>
                    <p className="mt-1 font-black text-[#284736]">{value as string}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <aside className="rounded-[24px] bg-[#174e37] p-6 text-white shadow-[0_18px_45px_rgba(23,78,55,0.2)]">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10">
            <ShieldCheck size={25} />
          </span>
          <h2 className="mt-5 text-2xl font-black">พร้อมยืนยัน</h2>
          <p className="mt-2 text-sm leading-6 text-[#c8d9ce]">
            เมื่อยืนยันแล้ว กรุณามาถึงโรงอาหารตามช่วงเวลาที่เลือก และแสดงรายการจองเมื่อเจ้าหน้าที่ขอตรวจสอบ
          </p>
          <div className="my-6 h-px bg-white/10" />
          <div className="mb-5 flex items-end justify-between">
            <span className="text-sm text-[#c8d9ce]">ค่าบริการ</span>
            <strong className="text-xl">ไม่มีค่าใช้จ่าย</strong>
          </div>
          <ActionButton onClick={confirm} className="w-full !bg-[#e59a3d] !text-[#3f2a0e]">
            ยืนยันการจอง
          </ActionButton>
          <p className="mt-4 text-center text-xs text-[#a9c0b1]">
            การกดยืนยันถือว่าคุณยอมรับกติกาการใช้โรงอาหาร
          </p>
        </aside>
      </div>
    </AppShell>
  )
}
