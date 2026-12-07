import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  MapPin,
  QrCode,
  RotateCcw,
  ScanLine,
  TicketCheck,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking } from '../app/booking-context'

export function MyBookingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const booking = useBooking()

  const [showCancel, setShowCancel] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [manualTable, setManualTable] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState<number>(300)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const hasBooking = Boolean(booking.confirmed && booking.slot && booking.seat)

  useEffect(() => {
    if (!hasBooking || booking.checkedIn || !booking.expiresAt) return
    const tick = () => {
      const rem = Math.max(0, Math.ceil((booking.expiresAt! - Date.now()) / 1000))
      setSecondsLeft(rem)
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [hasBooking, booking.checkedIn, booking.expiresAt])

  useEffect(() => {
    const qrParam = searchParams.get('checkin') || searchParams.get('table')
    if (qrParam && hasBooking && !booking.checkedIn) {
      const res = booking.checkInTable(qrParam)
      setFeedback(res)
      searchParams.delete('checkin')
      searchParams.delete('table')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, hasBooking, booking.checkedIn])

  useEffect(() => {
    if (!showScanner) return
    let stream: MediaStream | null = null
    let intervalId: number | null = null

    const initCam = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        const win = window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>
          }
        }
        if (win.BarcodeDetector) {
          const detector = new win.BarcodeDetector({ formats: ['qr_code'] })
          intervalId = window.setInterval(async () => {
            if (!videoRef.current) return
            try {
              const found = await detector.detect(videoRef.current)
              if (found.length > 0 && found[0].rawValue) {
                const res = booking.checkInTable(found[0].rawValue)
                setFeedback(res)
                if (res.ok) setShowScanner(false)
              }
            } catch {}
          }, 500)
        }
      } catch {
        setFeedback({
          ok: false,
          message: 'เปิดกล้องไม่ได้ กรุณากรอกรหัสโต๊ะจากป้าย QR Code ด้านล่างแทน',
        })
      }
    }

    initCam()
    return () => {
      if (intervalId) clearInterval(intervalId)
      if (stream) stream.getTracks().forEach((t) => t.stop())
    }
  }, [showScanner])

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualTable.trim()) return
    const res = booking.checkInTable(manualTable)
    setFeedback(res)
    if (res.ok) {
      setShowScanner(false)
      setManualTable('')
    }
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  if (!hasBooking || !booking.slot || !booking.seat) {
    return (
      <AppShell backTo="/" showSteps={false}>
        <div className="mx-auto grid min-h-[65vh] max-w-xl place-items-center text-center">
          <div>
            {booking.lastExpiredNotice ? (
              <>
                <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#fff0ed] text-[#b44536]">
                  <AlertTriangle size={36} />
                </span>
                <h1 className="mt-6 text-3xl font-black text-[#8f3326]">หมดเวลาเช็กอิน 5 นาที</h1>
                <p className="mt-3 leading-7 text-[#6a7e70]">
                  ระบบยกเลิกการจองอัตโนมัติและระงับสิทธิ์การจองชั่วคราว 24 ชั่วโมง
                </p>
              </>
            ) : (
              <>
                <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#e8f2e8] text-[#145c3d]">
                  <CalendarCheck size={36} />
                </span>
                <h1 className="mt-6 text-3xl font-black">ยังไม่มีรายการจอง</h1>
                <p className="mt-3 leading-7 text-[#6a7e70]">
                  เริ่มเลือกรอบพักและที่นั่งที่ต้องการ ระบบจะแสดงรายละเอียดที่หน้านี้
                </p>
              </>
            )}
            <ActionButton
              onClick={() => {
                booking.clearExpiredNotice()
                navigate('/')
              }}
              className="mt-7"
            >
              กลับหน้าแรก
            </ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  const seatText =
    booking.seat.zone === 'C'
      ? `โซน C • ${booking.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || ''}`
      : `โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table} • จองทั้งโต๊ะ`

  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="MY BOOKING"
        title="รายการจองของฉัน"
        description="เมื่อถึงโต๊ะแล้ว กรุณาสแกน QR Code ประจำโต๊ะภายใน 5 นาที"
        aside={
          booking.checkedIn ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-[#dff0e2] px-4 py-2 text-sm font-black text-[#237044]">
              <span className="size-2 rounded-full bg-[#2a9154]" />
              เช็กอินสำเร็จ ({booking.checkedInAt} น.)
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-[#fff3dc] px-4 py-2 text-sm font-black text-[#9a5b13]">
              <span className="size-2 animate-ping rounded-full bg-[#df8d2d]" />
              รอเช็กอิน • เหลือ {formatTime(secondsLeft)}
            </span>
          )
        }
      />

      {feedback && (
        <div
          className={`mx-auto mb-6 flex max-w-5xl items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm font-bold ${
            feedback.ok
              ? 'border-[#b8dec2] bg-[#eaf7ed] text-[#1f633b]'
              : 'border-[#e7b8b0] bg-[#fff3f1] text-[#8f3326]'
          }`}
        >
          <div className="flex items-center gap-3">
            {feedback.ok ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
            <span>{feedback.message}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 opacity-70 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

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
            {booking.checkedIn ? (
              <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#bde0c5] bg-[#eef8f0] p-4 text-[#1c5e38]">
                <CheckCircle2 size={24} className="shrink-0 text-[#237044]" />
                <div>
                  <p className="font-black">ยืนยันถึงโต๊ะเรียบร้อยแล้ว ({booking.checkedInAt} น.)</p>
                  <p className="text-xs text-[#437356]">สามารถนั่งรับประทานอาหารในรอบเวลานี้ได้ตามปกติ</p>
                </div>
              </div>
            ) : (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f2d5a7] bg-[#fff9ef] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-[#b96d18]">กรุณายืนยันว่าถึงโต๊ะภายใน 5 นาที</p>
                  <p className="mt-1 text-3xl font-black tabular-nums text-[#8a4b08]">
                    {formatTime(secondsLeft)} <span className="text-sm font-bold">นาที</span>
                  </p>
                  <p className="mt-1 text-xs text-[#8f6738]">
                    หากไม่สแกน QR Code ที่โต๊ะ {booking.seat.table} ภายในเวลา ระบบจะยกเลิกอัตโนมัติ
                  </p>
                </div>
                <ActionButton
                  onClick={() => setShowScanner(true)}
                  className="shrink-0 !bg-[#df8d2d] !text-white hover:!bg-[#c97b20]"
                >
                  <ScanLine size={18} />
                  สแกน QR เช็กอิน
                </ActionButton>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f8f4] p-4">
                <UserRound size={19} className="mb-3 text-[#df8d2d]" />
                <p className="text-xs font-bold text-[#829087]">ผู้จอง</p>
                <p className="mt-1 font-black text-[#294836]">{booking.student.name}</p>
              </div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4">
                <CalendarCheck size={19} className="mb-3 text-[#df8d2d]" />
                <p className="text-xs font-bold text-[#829087]">ระดับชั้น</p>
                <p className="mt-1 font-black text-[#294836]">
                  {booking.student.grade}/{booking.student.room} • {booking.student.studentId}
                </p>
              </div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4">
                <Clock3 size={19} className="mb-3 text-[#df8d2d]" />
                <p className="text-xs font-bold text-[#829087]">รอบและเวลา</p>
                <p className="mt-1 font-black text-[#294836]">
                  {booking.slot.round} • {booking.slot.time}
                </p>
              </div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4">
                <MapPin size={19} className="mb-3 text-[#df8d2d]" />
                <p className="text-xs font-bold text-[#829087]">โต๊ะและที่นั่ง</p>
                <p className="mt-1 font-black text-[#294836]">{seatText}</p>
              </div>
            </div>
          </div>
        </section>

        <aside className="h-fit rounded-[24px] border border-[#d9e4d7] bg-white p-6">
          <h2 className="font-black">จัดการการจอง</h2>
          <p className="mt-2 text-sm leading-6 text-[#718477]">
            เมื่อเดินมาถึงโต๊ะแล้ว ให้กดสแกน QR Code ประจำโต๊ะเพื่อยืนยันสิทธิ์เข้าใช้งาน
          </p>
          {!booking.checkedIn && (
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3 font-bold text-white transition hover:bg-[#123d2b]"
            >
              <QrCode size={18} />
              สแกน QR Code ที่โต๊ะ
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCancel(true)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4c9c4] px-4 py-3 font-bold text-[#a04538] transition hover:bg-[#fff4f2]"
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

      {showScanner && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/60 p-5 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-xl bg-[#eef5eb] text-[#145c3d]">
                  <QrCode size={20} />
                </span>
                <div>
                  <h2 className="text-lg font-black">เช็กอินที่โต๊ะ {booking.seat.table}</h2>
                  <p className="text-xs text-[#6a7e70]">ส่องกล้องไปที่ QR Code บนโต๊ะของคุณ</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="rounded-lg p-2 text-[#6a7e70] hover:bg-[#f2f5f0]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-2xl bg-black">
              <video ref={videoRef} className="size-full object-cover" playsInline muted />
            </div>
            <form onSubmit={submitManual} className="mt-4">
หรือกรอกรหัสโต๊ะจากป้าย QR Code (เช่น {booking.seat.table})
<input
type="text"
value={manualTable}
onChange={(e) => setManualTable(e.target.value)}
placeholder={รหัสโต๊ะ เช่น ${booking.seat.table}}
className="field-input flex-1 uppercase"
/>

ยืนยัน





)}
{showCancel && (





ยืนยันการยกเลิก?
ที่นั่งของคุณจะถูกคืนเข้าสู่ระบบ และไม่สามารถเรียกคืนรายการเดิมได้
<button
type="button"
onClick={() => setShowCancel(false)}
className="rounded-xl border border-[#d9e3d6] px-4 py-3 font-bold"
>
เก็บรายการไว้

<button
type="button"
onClick={() => {
booking.cancelBooking()
setShowCancel(false)
}}
className="rounded-xl bg-[#a8483b] px-4 py-3 font-bold text-white"
>
ยืนยันการยกเลิก




)}

)
}
