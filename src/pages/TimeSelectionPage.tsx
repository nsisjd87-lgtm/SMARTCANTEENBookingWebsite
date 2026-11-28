import { Clock3, GraduationCap } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { useBooking, type TimeSlot } from '../app/booking-context'

const rounds = [
  {
    round: 'รอบที่ 1',
    grade: 'ม.4',
    fullTime: '11:00–11:50 น.',
    slots: [
      ['11:00–11:15 น.', 'กลุ่มที่ 1'],
      ['11:15–11:30 น.', 'กลุ่มที่ 2'],
      ['11:30–11:45 น.', 'กลุ่มที่ 3'],
      ['11:45–11:50 น.', 'กลุ่มที่ 4'],
    ],
  },
  {
    round: 'รอบที่ 2',
    grade: 'ม.5–ม.6',
    fullTime: '11:50–12:40 น.',
    slots: [
      ['11:50–12:05 น.', 'กลุ่มที่ 1'],
      ['12:05–12:20 น.', 'กลุ่มที่ 2'],
      ['12:20–12:35 น.', 'กลุ่มที่ 3'],
      ['12:35–12:40 น.', 'กลุ่มที่ 4'],
    ],
  },
]

export function TimeSelectionPage() {
  const navigate = useNavigate()
  const booking = useBooking()

  const selectSlot = (slot: TimeSlot) => {
    booking.setSlot(slot)
    navigate('/select-seat')
  }

  return (
    <AppShell backTo="/">
      <PageHeading
        eyebrow="ขั้นตอนที่ 1 จาก 3"
        title="เลือกรอบพักและเวลาจอง"
        description="เลือกรอบที่ตรงกับระดับชั้นของคุณ แล้วเลือกช่วงเวลาที่สะดวกเพื่อไปเลือกโต๊ะต่อ"
        aside={
          booking.student.name && (
            <div className="rounded-xl border border-[#d8e3d5] bg-white px-4 py-3 text-sm">
              <span className="text-[#718477]">ผู้จอง </span>
              <strong>{booking.student.name}</strong>
              <span className="mx-2 text-[#c1cec1]">•</span>
              <strong>
                {booking.student.grade}/{booking.student.room}
              </strong>
            </div>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {rounds.map((round) => (
          <section
            key={round.round}
            className={`overflow-hidden rounded-[24px] border border-[#d8e3d5] bg-white shadow-[0_12px_40px_rgba(38,72,50,0.06)] ${
              (booking.student.grade === 'ม.4' && round.grade !== 'ม.4') ||
              ((booking.student.grade === 'ม.5' || booking.student.grade === 'ม.6') &&
                round.grade !== 'ม.5–ม.6')
                ? 'opacity-60'
                : ''
            }`}
          >
            <div className="flex items-center justify-between bg-[#174e37] px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-white/10">
                  <GraduationCap size={23} />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#bcd3c5]">{round.round}</p>
                  <h2 className="text-xl font-black">ระดับชั้น {round.grade}</h2>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#bcd3c5]">เวลาพัก</p>
                <p className="font-bold">{round.fullTime}</p>
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <div className="mb-3 grid grid-cols-[1fr_auto] px-3 text-xs font-bold text-[#809084]">
                <span>ช่วงเวลา</span>
                <span>กลุ่ม</span>
              </div>
              <div className="space-y-2">
                {round.slots.map(([time, group]) => {
                  const selected = booking.slot?.time === time
                  const allowed =
                    booking.student.grade === 'ม.4'
                      ? round.grade === 'ม.4'
                      : (booking.student.grade === 'ม.5' || booking.student.grade === 'ม.6') &&
                        round.grade === 'ม.5–ม.6'
                  return (
                    <button
                      key={time}
                      type="button"
                      disabled={!allowed}
                      onClick={() =>
                        selectSlot({
                          round: round.round,
                          grade: round.grade,
                          time,
                          group,
                        })
                      }
                      className={`group flex w-full items-center justify-between rounded-xl border px-4 py-4 text-left transition ${
                        selected
                          ? 'border-[#145c3d] bg-[#edf5eb]'
                          : !allowed
                            ? 'cursor-not-allowed border-[#e3e6e1] bg-[#f1f2ef] text-[#929b94]'
                          : 'border-[#e3eae0] hover:border-[#9db9a5] hover:bg-[#f8faf7]'
                      }`}
                    >
                      <span className="flex items-center gap-3 font-black">
                        <Clock3 size={18} className="text-[#df8d2d]" />
                        {time}
                      </span>
                      <span className="rounded-full bg-[#f0f4ee] px-3 py-1 text-xs font-bold text-[#547060] group-hover:bg-white">
                        {group}
                      </span>
                    </button>
                  )
                })}
              </div>
              {((booking.student.grade === 'ม.4' && round.grade !== 'ม.4') ||
                ((booking.student.grade === 'ม.5' || booking.student.grade === 'ม.6') &&
                  round.grade !== 'ม.5–ม.6')) && (
                <p className="mt-4 rounded-xl bg-[#fff5e8] px-4 py-3 text-center text-xs font-bold text-[#8a5a22]">
                  รอบนี้ไม่เปิดสำหรับนักเรียนระดับชั้น {booking.student.grade}
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-[#718477]">
        เมื่อเลือกเวลา ระบบจะพาไปเลือกโซนและที่นั่งทันที
      </p>
    </AppShell>
  )
}
