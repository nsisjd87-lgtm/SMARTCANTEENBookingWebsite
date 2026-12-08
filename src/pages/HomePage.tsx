import { useEffect, useState, type FormEvent } from 'react'
import { CalendarCheck, CheckCircle2, Clock3, ShieldCheck, Users } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { ActionButton } from '../components/ActionButton'
import { useBooking, type Student } from '../app/booking-context'

const BANNED_IDS = ['00000', '11111', '22222', '33333', '44444', '55555', '66666', '77777', '88888', '99999', '12345', '54321']

export function HomePage() {
  const navigate = useNavigate()
  const booking = useBooking()
  const [student, setStudent] = useState<Student>(booking.student)
  const [error, setError] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const qrCheckin = params.get('checkin') || params.get('table')
    if (qrCheckin) {
      navigate(`/my-booking?checkin=${encodeURIComponent(qrCheckin)}`, { replace: true })
    }
  }, [navigate])

  const startBooking = (event: FormEvent) => {
    event.preventDefault()
    const cleanName = student.name.trim()
    if (!cleanName || !student.grade || !student.room || !student.studentId) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่องก่อนเริ่มจอง')
      return
    }
    if (!cleanName.includes(' ') || cleanName.length < 5) {
      setError('กรุณากรอกชื่อและนามสกุลจริง (มีเว้นวรรคคั่น)')
      return
    }
    if (!/^\d{5}$/.test(student.studentId) || BANNED_IDS.includes(student.studentId)) {
      setError('รหัสประจำตัวต้องเป็นตัวเลข 5 หลักที่ถูกต้อง (ห้ามเลขซ้ำหรือเลขเรียง)')
      return
    }
    const now = Date.now()
    if ((booking.bannedUntil && now < booking.bannedUntil) || (booking.bannedStudentIds[student.studentId] && now < booking.bannedStudentIds[student.studentId])) {
      setError('รหัสหรือเครื่องนี้ถูกระงับสิทธิ์การจองชั่วคราว 24 ชั่วโมง เนื่องจากไม่มาเช็กอินตามเวลา')
      return
    }
    booking.setStudent({ ...student, name: cleanName })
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
            เมื่อยืนยันการจองแล้ว กรุณาสแกนเช็กอินที่โต๊ะภายใน 5 นาที หากไม่มาตามเวลาจะถูกระงับสิทธิ์ 24 ชม.
          </p>
          <div className="space-y-4">
            <div>
              <span className="field-label">ชื่อ–นามสกุล</span>
              <input
                className="field-input"
                value={student.name}
                onChange={(e) => setStudent({ ...student, name: e.target.value })}
                placeholder="กรอกชื่อและนามสกุล (เว้นวรรค)"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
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
              </div>
              <div>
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
              </div>
            </div>
            <div>
              <span className="field-label">รหัสประจำตัวนักเรียน (5 หลัก)</span>
              <input
                className="field-input"
                inputMode="numeric"
                maxLength={5}
                value={student.studentId}
                onChange={(e) =>
                  setStudent({ ...student, studentId: e.target.value.replace(/\D/g, '') })
                }
                placeholder="กรอกตัวเลข 5 หลัก"
              />
            </div>
          </div>
          {error && <p className="mt-4 text-sm font-bold text-[#b44536]">{error}</p>}
          <ActionButton type=”submit“ className=”mt-6 w-full“>
            เริ่มจองที่นั่ง
          </ActionButton>
          <button
            type=”button“
            onClick={() => navigate(’/my-booking‘)}
            className=”mt-3 w-full rounded-xl px-5 py-3 text-sm font-bold text-[#426451] transition hover:bg-[#f3f7f1]“
          >
            ตรวจสอบการจอง
          </button>
          <div className=”mt-4 flex items-center justify-center gap-1.5“>
            <span className=”size-1.5 rounded-full bg-[#dce6d8]“ />
            <button
              type=”button“
              onClick={() => navigate(’/admin‘)}
              aria-label=”settings“
              className=”size-2 rounded-full bg-[#c3d3c4] transition hover:bg-[#174e37]“
            />
            <span className=”size-1.5 rounded-full bg-[#dce6d8]“ />
          </div>
        </form>
      </section>
    </AppShell>
  )
}
import { useEffect, useState, type FormEvent } from 'react'
import { CalendarCheck, CheckCircle2, Clock3, ShieldCheck, Users } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { ActionButton } from '../components/ActionButton'
import { useBooking, type Student } from '../app/booking-context'

const BANNED_IDS = ['00000', '11111', '22222', '33333', '44444', '55555', '66666', '77777', '88888', '99999', '12345', '54321']

export function HomePage() {
  const navigate = useNavigate()
  const booking = useBooking()
  const [student, setStudent] = useState<Student>(booking.student)
  const [error, setError] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const qrCheckin = params.get('checkin') || params.get('table')
    if (qrCheckin) {
      navigate(`/my-booking?checkin=${encodeURIComponent(qrCheckin)}`, { replace: true })
    }
  }, [navigate])

  const startBooking = (event: FormEvent) => {
    event.preventDefault()
    const cleanName = student.name.trim()
    if (!cleanName || !student.grade || !student.room || !student.studentId) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่องก่อนเริ่มจอง')
      return
    }
    if (!cleanName.includes(' ') || cleanName.length < 5) {
      setError('กรุณากรอกชื่อและนามสกุลจริง (มีเว้นวรรคคั่น)')
      return
    }
    if (!/^\d{5}$/.test(student.studentId) || BANNED_IDS.includes(student.studentId)) {
      setError('รหัสประจำตัวต้องเป็นตัวเลข 5 หลักที่ถูกต้อง (ห้ามเลขซ้ำหรือเลขเรียง)')
      return
    }
    const now = Date.now()
    if ((booking.bannedUntil && now < booking.bannedUntil) || (booking.bannedStudentIds[student.studentId] && now < booking.bannedStudentIds[student.studentId])) {
      setError('รหัสหรือเครื่องนี้ถูกระงับสิทธิ์การจองชั่วคราว 24 ชั่วโมง เนื่องจากไม่มาเช็กอินตามเวลา')
      return
    }
    booking.setStudent({ ...student, name: cleanName })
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
            เมื่อยืนยันการจองแล้ว กรุณาสแกนเช็กอินที่โต๊ะภายใน 5 นาที หากไม่มาตามเวลาจะถูกระงับสิทธิ์ 24 ชม.
          </p>
          <div className="space-y-4">
            <div>
              <span className="field-label">ชื่อ–นามสกุล</span>
              <input
                className="field-input"
                value={student.name}
                onChange={(e) => setStudent({ ...student, name: e.target.value })}
                placeholder="กรอกชื่อและนามสกุล (เว้นวรรค)"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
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
              </div>
              <div>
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
              </div>
            </div>
            <div>
              <span className="field-label">รหัสประจำตัวนักเรียน (5 หลัก)</span>
              <input
                className="field-input"
                inputMode="numeric"
                maxLength={5}
                value={student.studentId}
                onChange={(e) =>
                  setStudent({ ...student, studentId: e.target.value.replace(/\D/g, '') })
                }
                placeholder="กรอกตัวเลข 5 หลัก"
              />
            </div>
          </div>
          {error && <p className="mt-4 text-sm font-bold text-[#b44536]">{error}</p>}
          <ActionButton type=”submit“ className=”mt-6 w-full“>
            เริ่มจองที่นั่ง
          </ActionButton>
          <button
            type=”button“
            onClick={() => navigate(’/my-booking‘)}
            className=”mt-3 w-full rounded-xl px-5 py-3 text-sm font-bold text-[#426451] transition hover:bg-[#f3f7f1]“
          >
            ตรวจสอบการจอง
          </button>
          <div className=”mt-4 flex items-center justify-center gap-1.5“>
            <span className=”size-1.5 rounded-full bg-[#dce6d8]“ />
            <button
              type=”button“
              onClick={() => navigate(’/admin‘)}
              aria-label=”settings“
              className=”size-2 rounded-full bg-[#c3d3c4] transition hover:bg-[#174e37]“
            />
            <span className=”size-1.5 rounded-full bg-[#dce6d8]“ />
          </div>
        </form>
      </section>
    </AppShell>
  )
}
