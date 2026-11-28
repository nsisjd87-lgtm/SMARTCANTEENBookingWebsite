import { useState, type FormEvent } from 'react'
import { CalendarCheck, CheckCircle2, Clock3, ShieldCheck, Users } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { ActionButton } from '../components/ActionButton'
import { useBooking, type Student } from '../app/booking-context'

export function HomePage() {
  const navigate = useNavigate()
  const booking = useBooking()
  const [student, setStudent] = useState<Student>(booking.student)
  const [error, setError] = useState('')

  const startBooking = (event: FormEvent) => {
    event.preventDefault()
    if (!student.name || !student.grade || !student.room || !student.studentId) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่องก่อนเริ่มจอง')
      return
    }
    if (!/^\d{5,12}$/.test(student.studentId)) {
      setError('รหัสประจำตัวนักเรียนต้องเป็นตัวเลข 5–12 หลัก')
      return
    }
    booking.setStudent(student)
    navigate('/select-time')
  }

  return (
    <AppShell showSteps={false}>
      <section className="grid min-h-[calc(100vh-150px)] items-center gap-10 py-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e8f2e8] px-3 py-1.5 text-xs font-bold text-[#286047]">
            <CheckCircle2 size={15} />
            ระบบจองที่นั่งโรงอาหารอัจฉริยะ
          </span>
          <h1 className="mt-6 max-w-xl text-5xl font-black leading-[1.08] tracking-[-0.045em] text-[#153a2a] sm:text-6xl">
            มื้อเที่ยงที่
            <br />
            <span className="text-[#df8d2d]">ง่ายกว่าเดิม</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-[#5e7566]">
            เลือกรอบพัก จองโต๊ะหรือที่นั่งล่วงหน้า ลดเวลารอ และใช้เวลาพักกลางวันได้อย่างเต็มที่
          </p>
          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {[
              [Clock3, 'เลือกเวลา', 'ตามรอบชั้นเรียน'],
              [Users, 'เลือกที่นั่ง', 'โต๊ะกลุ่มหรือรายคน'],
              [CalendarCheck, 'ตรวจสอบได้', 'จัดการการจองง่าย'],
            ].map(([Icon, title, text]) => {
              const FeatureIcon = Icon as typeof Clock3
              return (
                <div key={title as string} className="rounded-2xl border border-[#dce6d8] bg-white p-4">
                  <FeatureIcon size={20} className="mb-3 text-[#df8d2d]" />
                  <p className="text-sm font-black">{title as string}</p>
                  <p className="mt-1 text-xs leading-5 text-[#718477]">{text as string}</p>
                </div>
              )
            })}
          </div>
        </div>

        <form
          onSubmit={startBooking}
          className="rounded-[28px] border border-[#d8e3d5] bg-white p-6 shadow-[0_22px_70px_rgba(38,72,50,0.10)] sm:p-8"
        >
          <div className="mb-7 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#df8d2d]">เริ่มต้นการจอง</p>
              <h2 className="mt-1 text-2xl font-black">ยืนยันข้อมูลนักเรียน</h2>
            </div>
            <span className="grid size-11 place-items-center rounded-2xl bg-[#edf5eb] text-[#145c3d]">
              <ShieldCheck size={23} />
            </span>
          </div>
          <p className="mb-5 rounded-xl bg-[#f5f8f3] px-4 py-3 text-xs leading-5 text-[#667b6d]">
            ข้อมูลนี้ใช้เพื่อรักษาความปลอดภัยและยืนยันสิทธิ์การจองของนักเรียนเท่านั้น
          </p>
          <div className="space-y-4">
            <label className="block">
              <span className="field-label">ชื่อ–นามสกุล</span>
              <input
                className="field-input"
                value={student.name}
                onChange={(e) => setStudent({ ...student, name: e.target.value })}
                placeholder="กรอกชื่อและนามสกุล"
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label>
                <span className="field-label">ระดับชั้น</span>
                <select
                  className="field-input"
                  value={student.grade}
                  onChange={(e) => setStudent({ ...student, grade: e.target.value })}
                >
                  <option value="">เลือกชั้น</option>
                  <option>ม.4</option>
                  <option>ม.5</option>
                  <option>ม.6</option>
                </select>
              </label>
              <label>
                <span className="field-label">ห้อง</span>
                <select
                  className="field-input"
                  value={student.room}
                  onChange={(e) => setStudent({ ...student, room: e.target.value })}
                >
                  <option value="">เลือกห้อง</option>
                  {Array.from({ length: 15 }, (_, index) => (
                    <option key={index + 1}>{index + 1}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="field-label">รหัสประจำตัวนักเรียน</span>
              <input
                className="field-input"
                inputMode="numeric"
                value={student.studentId}
                onChange={(e) =>
                  setStudent({ ...student, studentId: e.target.value.replace(/\D/g, '') })
                }
                placeholder="กรอกรหัสประจำตัวนักเรียน"
              />
            </label>
          </div>
          {error && <p className="mt-4 text-sm font-bold text-[#b44536]">{error}</p>}
          <ActionButton type="submit" className="mt-6 w-full">
            เริ่มจองที่นั่ง
          </ActionButton>
          <button
            type="button"
            onClick={() => navigate('/my-booking')}
            className="mt-3 w-full rounded-xl px-5 py-3 text-sm font-bold text-[#426451] transition hover:bg-[#f3f7f1]"
          >
            ตรวจสอบการจอง
          </button>
        </form>
      </section>
    </AppShell>
  )
}
