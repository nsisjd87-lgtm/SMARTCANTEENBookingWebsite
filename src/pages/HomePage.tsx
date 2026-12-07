import { useState, type FormEvent } from 'react'
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock3, ShieldCheck, Users } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { ActionButton } from '../components/ActionButton'
import { useBooking, type Student } from '../app/booking-context'

// รายการรหัส 5 หลักที่มักถูกกรอกเล่น (เลขซ้ำ / เลขเรียง)
const BLOCKED_IDS = new Set([
  '00000',
  '11111',
  '22222',
  '33333',
  '44444',
  '55555',
  '66666',
  '77777',
  '88888',
  '99999',
  '12345',
  '54321',
  '01234',
  '98765',
])

function isValidFullName(rawName: string) {
  const cleaned = rawName.trim().replace(/\s+/g, ' ')
  const parts = cleaned.split(' ')
  // ต้องมีชื่อและนามสกุลแยกกันอย่างน้อย 2 ส่วน และแต่ละส่วนยาวอย่างน้อย 2 ตัวอักษร
  if (parts.length < 2 || parts[0].length < 2 || parts[1].length < 2) return false
  // ป้องกันการพิมพ์ตัวอักษรเดิมซ้ำติดกันเกิน 3 ตัว เช่น "aaaa" หรือ "กกกก"
  if (/(.)\1{3,}/.test(cleaned)) return false
  return true
}

export function HomePage() {
  const navigate = useNavigate()
  const booking = useBooking()
  const [student, setStudent] = useState<Student>(booking.student)
  const [error, setError] = useState('')

  const hasActiveBooking = booking.confirmed && booking.slot && booking.seat
  const now = Date.now()
  const deviceBanExpiry = booking.bannedUntil && booking.bannedUntil > now ? booking.bannedUntil : null
  const idBanExpiry =
    student.studentId &&
    booking.bannedStudentIds[student.studentId] &&
    booking.bannedStudentIds[student.studentId] > now
      ? booking.bannedStudentIds[student.studentId]
      : null
  const activeBanUntil = deviceBanExpiry || idBanExpiry

  const formatBanRemaining = (until: number) => {
    const diffMs = Math.max(0, until - Date.now())
    const hours = Math.floor(diffMs / (1000 * 60 * 60))
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
    return `${hours} ชั่วโมง ${mins} นาที`
  }

  const startBooking = (event: FormEvent) => {
    event.preventDefault()
    setError('')

    if (hasActiveBooking) {
      setError('คุณมีรายการจองที่กำลังใช้งานอยู่แล้ว (จำกัด 1 คนต่อ 1 โต๊ะ)')
      return
    }

    if (activeBanUntil) {
      setError(
        `บัญชีหรืออุปกรณ์นี้ถูกระงับสิทธิ์การจองชั่วคราว เนื่องจากไม่มาเช็กอินภายใน 5 นาที (เหลือเวลาอีก ${formatBanRemaining(activeBanUntil)})`
      )
      return
    }

    if (!student.name || !student.grade || !student.room || !student.studentId) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่องก่อนเริ่มจอง')
      return
    }

    if (!isValidFullName(student.name)) {
      setError('กรุณากรอกชื่อและนามสกุลจริงให้ครบถ้วน (เว้นวรรคระหว่างชื่อกับนามสกุล)')
      return
    }

    if (!/^\d{5}$/.test(student.studentId)) {
      setError('รหัสประจำตัวนักเรียนต้องเป็นตัวเลข 5 หลักเท่านั้น')
      return
    }

    if (BLOCKED_IDS.has(student.studentId)) {
      setError('รหัสประจำตัวไม่ถูกต้อง กรุณากรอกรหัสประจำตัวนักเรียนจริง 5 หลัก')
      return
    }

    booking.setStudent({ ...student, name: student.name.trim().replace(/\s+/g, ' ') })
    navigate('/select-time')
  }

  return (
    <AppShell showSteps={false}>
      {booking.lastExpiredNotice && (
        <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-[#e7b8b0] bg-[#fff3f1] px-5 py-4 text-sm text-[#8f3326]">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-[#c44536]" />
            <div>
              <p className="font-black">รายการจองก่อนหน้าถูกยกเลิกอัตโนมัติ</p>
              <p className="mt-1 leading-6">
                เนื่องจากคุณไม่ได้สแกน QR Code เช็กอินที่โต๊ะภายใน 5 นาที ระบบจึงคืนที่นั่งให้ผู้อื่นและระงับสิทธิ์การจองชั่วคราว 24 ชั่วโมง
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={booking.clearExpiredNotice}
            className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold hover:bg-[#f9dfdb]"
          >
            รับทราบ
          </button>
        </div>
      )}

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
              [Clock3, 'ยืนยันใน 5 นาที', 'สแกน QR เมื่อถึงโต๊ะ'],
              [Users, '1 คน / 1 โต๊ะ', 'ป้องกันการจองซ้ำ'],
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
            กติกา: ต้องสแกน QR Code ที่โต๊ะภายใน 5 นาทีหลังจอง หากไม่มาตามกำหนดระบบจะยกเลิกอัตโนมัติและระงับสิทธิ์ 24 ชม.
          </p>
          <div className="space-y-4">
            <label className="block">
              <span className="field-label">ชื่อ–นามสกุล</span>
              <input
                className="field-input"
                value={student.name}
                onChange={(e) => setStudent({ ...student, name: e.target.value })}
                placeholder="เช่น เด็กชายเรียนดี มีวินัย"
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
              <span className="field-label">รหัสประจำตัวนักเรียน (5 หลัก)</span>
              <input
                className="field-input"
                inputMode="numeric"
                maxLength={5}
                value={student.studentId}
                onChange={(e) =>
                  setStudent({ ...student, studentId: e.target.value.replace(/\D/g, '').slice(0, 5) })
                }
                placeholder="กรอกตัวเลข 5 หลัก"
              />
            </label>
          </div>
          {error && <p className="mt-4 text-sm font-bold text-[#b44536]">{error}</p>}

          {hasActiveBooking ? (
            <ActionButton
              type="button"
              onClick={() => navigate('/my-booking')}
              className="mt-6 w-full !bg-[#e59a3d] !text-[#3f2a0e]"
            >
              ไปที่หน้าเช็กอิน / การจองของคุณ
            </ActionButton>
          ) : (
            <ActionButton type="submit" className="mt-6 w-full">
              เริ่มจองที่นั่ง
            </ActionButton>
          )}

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

          <button
            type="button"
            onClick={() => navigate('/my-booking')}
            className="mt-3 w-full rounded-xl px-5 py-3 text-sm font-bold text-[#426451] transition hover:bg-[#f3f7f1]"
          >
            ตรวจสอบการจอง
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="mt-1 w-full rounded-xl px-5 py-2 text-xs font-bold text-[#8a9e91] transition hover:text-[#174e37]"
          >
            สำหรับผู้ดูแลระบบ
          </button>
