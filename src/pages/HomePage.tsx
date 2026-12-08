
import { useEffect, useState, type FormEvent } from 'react'
import {
  CalendarCheck,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { ActionButton } from '../components/ActionButton'
import { useBooking, type Student } from '../app/booking-context'

const BANNED_IDS = [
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
]

const FEATURES: {
  Icon: LucideIcon
  title: string
  description: string
}[] = [
  {
    Icon: Clock3,
    title: 'เลือกเวลา',
    description: 'ตามรอบชั้นเรียน',
  },
  {
    Icon: Users,
    title: 'เลือกที่นั่ง',
    description: 'โต๊ะกลุ่มหรือรายคน',
  },
  {
    Icon: CalendarCheck,
    title: 'ตรวจสอบได้',
    description: 'จัดการการจองง่าย',
  },
]

export function HomePage() {
  const navigate = useNavigate()
  const booking = useBooking()

  const [student, setStudent] = useState<Student>(booking.student)
  const [error, setError] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const qrCheckin = params.get('checkin') || params.get('table')

    if (qrCheckin) {
      navigate(
        `/my-booking?checkin=${encodeURIComponent(qrCheckin)}`,
        { replace: true }
      )
    }
  }, [navigate])

  const startBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const cleanName = student.name.trim()
    const cleanStudentId = student.studentId.trim()

    if (
      !cleanName ||
      !student.grade ||
      !student.room ||
      !cleanStudentId
    ) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่องก่อนเริ่มจอง')
      return
    }

    if (!cleanName.includes(' ') || cleanName.length < 5) {
      setError('กรุณากรอกชื่อและนามสกุลจริง โดยเว้นวรรคระหว่างชื่อ')
      return
    }

    if (
      !/^\d{5}$/.test(cleanStudentId) ||
      BANNED_IDS.includes(cleanStudentId)
    ) {
      setError('รหัสประจำตัวต้องเป็นตัวเลข 5 หลักที่ถูกต้อง')
      return
    }

    const now = Date.now()

    const deviceIsBanned =
      booking.bannedUntil && now < booking.bannedUntil

    const studentIsBanned =
      booking.bannedStudentIds[cleanStudentId] &&
      now < booking.bannedStudentIds[cleanStudentId]

    if (deviceIsBanned || studentIsBanned) {
      setError(
        'รหัสหรือเครื่องนี้ถูกระงับสิทธิ์การจองชั่วคราว 24 ชั่วโมง เนื่องจากไม่มาเช็กอินตามเวลา'
      )
      return
    }

    booking.setStudent({
      ...student,
      name: cleanName,
      studentId: cleanStudentId,
    })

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
            <span className="text-[#df8d2d]">
              ง่ายกว่าเดิม
            </span>
          </h1>

          <p className="mt-5 max-w-lg text-lg leading-8 text-[#5e7566]">
            เลือกรอบพัก จองโต๊ะหรือที่นั่งล่วงหน้า ลดเวลารอ
            และใช้เวลาพักกลางวันได้อย่างเต็มที่
          </p>

          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {FEATURES.map(({ Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-[#dce6d8] bg-white p-4"
              >
                <Icon
                  size={20}
                  className="mb-3 text-[#df8d2d]"
                />
                <p className="text-sm font-black">
                  {title}
                </p>
                <p className="mt-1 text-xs leading-5 text-[#718477]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={startBooking}
          className="rounded-[28px] border border-[#d8e3d5] bg-white p-6 shadow-[0_22px_70px_rgba(38,72,50,0.10)] sm:p-8"
        >
          <div className="mb-7 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#df8d2d]">
                เริ่มต้นการจอง
              </p>
              <h2 className="mt-1 text-2xl font-black">
                ยืนยันข้อมูลนักเรียน
              </h2>
            </div>

            <span className="grid size-11 place-items-center rounded-2xl bg-[#edf5eb] text-[#145c3d]">
              <ShieldCheck size={23} />
            </span>
          </div>

          <p className="mb-5 rounded-xl bg-[#f5f8f3] px-4 py-3 text-xs leading-5 text-[#667b6d]">
            เมื่อยืนยันการจองแล้ว กรุณาสแกนเช็กอินที่โต๊ะภายใน 10 นาที
            หากไม่มาตามเวลาจะถูกระงับสิทธิ์ 24 ชั่วโมง
          </p>

          <div className="space-y-4">
            <div>
              <label className="field-label" htmlFor="student-name">
                ชื่อ–นามสกุล
              </label>
              <input
                id="student-name"
                className="field-input"
                value={student.name}
                onChange={(e) =>
                  setStudent({
                    ...student,
                    name: e.target.value,
                  })
                }
                placeholder="กรอกชื่อและนามสกุล (เว้นวรรค)"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label" htmlFor="student-grade">
                  ระดับชั้น
                </label>
                <select
                  id="student-grade"
                  className="field-input"
                  value={student.grade}
                  onChange={(e) =>
                    setStudent({
                      ...student,
                      grade: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">เลือกชั้น</option>
                  <option value="ม.4">ม.4</option>
                  <option value="ม.5">ม.5</option>
                  <option value="ม.6">ม.6</option>
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="student-room">
                  ห้อง
                </label>
                <select
                  id="student-room"
                  className="field-input"
                  value={student.room}
                  onChange={(e) =>
                    setStudent({
                      ...student,
                      room: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">เลือกห้อง</option>
                  {Array.from({ length: 15 }, (_, index) => (
                    <option
                      key={index + 1}
                      value={String(index + 1)}
                    >
                      {index + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="student-id">
                รหัสประจำตัวนักเรียน (5 หลัก)
              </label>
              <input
                id="student-id"
                className="field-input"
                inputMode="numeric"
                maxLength={5}
                value={student.studentId}
                onChange={(e) =>
                  setStudent({
                    ...student,
                    studentId: e.target.value.replace(/\D/g, ''),
                  })
                }
                placeholder="กรอกตัวเลข 5 หลัก"
                required
              />
            </div>
          </div>

          {error && (
            <p
              className="mt-4 text-sm font-bold text-[#b44536]"
              role="alert"
            >
              {error}
            </p>
          )}

          <ActionButton
            type="submit"
            className="mt-6 w-full"
          >
            เริ่มจองที่นั่ง
          </ActionButton>

          <button
            type="button"
            onClick={() => navigate('/my-booking')}
            className="mt-3 w-full rounded-xl px-5 py-3 text-sm font-bold text-[#426451] transition hover:bg-[#f3f7f1]"
          >
            ตรวจสอบการจอง
          </button>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            <span className="size-1.5 rounded-full bg-[#dce6d8]" />

            <button
              type="button"
              onClick={() => navigate('/admin')}
              aria-label="ไปหน้าผู้ดูแลระบบ"
              className="size-2 rounded-full bg-[#c3d3c4] transition hover:bg-[#174e37]"
            />

            <span className="size-1.5 rounded-full bg-[#dce6d8]" />
          </div>
        </form>
      </section>
    </AppShell>
  )
}
