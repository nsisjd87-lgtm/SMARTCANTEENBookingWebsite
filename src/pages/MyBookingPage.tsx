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
  const [manualTableInput, setManualTableInput] = useState('')
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState<number>(300)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const hasBooking = Boolean(booking.confirmed && booking.slot && booking.seat)

  // อัปเดตตัวเลขนับถอยหลัง 5 นาทีทุกวินาที
  useEffect(() => {
    if (!hasBooking || booking.checkedIn || !booking.expiresAt) return

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((booking.expiresAt! - Date.now()) / 1000))
      setSecondsLeft(remaining)
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [hasBooking, booking.checkedIn, booking.expiresAt])

  // รองรับการสแกน QR Code จากกล้องมือถือโดยตรงผ่าน URL เช่น /my-booking?checkin=A1
  useEffect(() => {
    const qrTable = searchParams.get('checkin') || searchParams.get('table')
    if (qrTable && hasBooking && !booking.checkedIn) {
      const result = booking.checkInTable(qrTable)
      setScanFeedback(result)
      searchParams.delete('checkin')
      searchParams.delete('table')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, hasBooking, booking.checkedIn])

  // เปิดกล้องสแกน QR Code ในหน้าเว็บ (รองรับ BarcodeDetector บนมือถือ/iPad)
  useEffect(() => {
    if (!showScanner) return
    let stream: MediaStream | null = null
    let scanInterval: number | null = null

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        if ('BarcodeDetector' in window) {
          const detector = new (
            window as unknown as {
              BarcodeDetector: new (opts: { formats: string[] }) => {
                detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>
              }
            }
          ).BarcodeDetector({
            formats: ['qr_code'],
          })

          scanInterval = window.setInterval(async () => {
            if (!videoRef.current) return
            try {
              const codes = await detector.detect(videoRef.current)
              if (codes.length > 0 && codes[0].rawValue) {
                const res = booking.checkInTable(codes[0].rawValue)
                setScanFeedback(res)
                if (res.ok) {
                  setShowScanner(false)
                }
              }
            } catch {
              // ข้ามเฟรมที่อ่านไม่ได้
            }
          }, 500)
        }
      } catch {
        setScanFeedback({
          ok: false,
          message: 'ไม่สามารถเปิดกล้องได้ กรุณากรอกรหัสโต๊ะที่ติดอยู่บนป้าย QR Code ด้านล่างแทน',
        })
      }
    }

    startCamera()

    return () => {
      if (scanInterval) clearInterval(scanInterval)
      if (stream) stream.getTracks().forEach((track) => track.stop())
    }
  }, [showScanner])

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualTableInput.trim()) return
    const result = booking.checkInTable(manualTableInput)
    setScanFeedback(result)
    if (result.ok) {
      setShowScanner(false)
      setManualTableInput('')
    }
  }

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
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
                  ระบบได้ยกเลิกการจองและคืนที่นั่งให้ผู้อื่นอัตโนมัติแล้ว พร้อมระงับสิทธิ์การจองชั่วคราว 24 ชั่วโมง
                </p>
              </>
            ) : (
              <>
                <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#e8f2e8] text-[#145c3d]">
                  <CalendarCheck size={36} />
                </span>
                <h1 className="mt-6 text-3xl font-black">ยังไม่มีรายการจอง</h1>
                <p className="mt-3 leading-7 text-[#6a7e70]">
                  เริ่มเลือกรอบพักและที่นั่งที่ต้องการ ระบบจะแสดงรายละเอียดการจองของคุณที่หน้านี้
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

  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="MY BOOKING"
        title="รายการจองของฉัน"
        description="เมื่อถึงโต๊ะแล้ว กรุณาสแกน QR Code ประจำโต๊ะภายใน 5 นาทีเพื่อยืนยันการเข้าใช้บริการ"
        aside={
          booking.checkedIn ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-[#dff0e2] px-4 py-2 text-sm font-black text-[#237044]">
              <span className="size-2 rounded-full bg-[#2a9154]" />
              เช็กอินสำเร็จ ({booking.checkedInAt} น.)
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-[#fff3dc] px-4 py-2 text-sm font-black text-[#9a5b13]">
              <span className="size-2 animate-ping rounded-full bg-[#df8d2d]" />
              รอเช็กอิน • เหลือ {formatCountdown(secondsLeft)}
            </span>
          )
        }
      />

      {scanFeedback && (
        <div
          className={`mx-auto mb-6 flex max-w-5xl items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm font-bold ${
            scanFeedback.ok
              ? 'border-[#b8dec2] bg-[#eaf7ed] text-[#1f633b]'
              : 'border-[#e7b8b0] bg-[#fff3f1] text-[#8f3326]'
          }`}
        >
          <div className="flex items-center gap-3">
            {scanFeedback.ok ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
            <span>{scanFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setScanFeedback(null)}
            className="p-1 opacity-70 hover:opacity-100"
          >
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
            {/* แถบสถานะนับถอยหลัง 5 นาที หรือ แสดงผลเช็กอินสำเร็จ */}
            {booking.checkedIn ? (
              <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#bde0c5] bg-[#eef8f0] p-4 text-[#1c5e38]">
                <CheckCircle2 size={24} className="shrink-0 text-[#237044]" />
                <div>
                  <p className="font-black">ยืนยันถึงโต๊ะเรียบร้อยแล้ว ({booking.checkedInAt} น.)</p>
                  <p className="text-xs text-[#437356]">คุณสามารถนั่งรับประทานอาหารในรอบเวลานี้ได้ตามปกติ</p>
                </div>
              </div>
            ) : (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f2d5a7] bg-[#fff9ef] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#b96d18]">
                    กรุณายืนยันว่าถึงโต๊ะภายใน 5 นาที
                  </p>
                  <p className="mt-1 text-3xl font-black tabular-nums text-[#8a4b08]">
                    {formatCountdown(secondsLeft)} <span className="text-sm font-bold">นาที</span>
                  </p>
                  <p className="mt-1 text-xs text-[#8f6738]">
                    หากไม่สแกน QR Code ที่โต๊ะ {booking.seat.table} ภายในเวลา ระบบจะยกเลิกอัตโนมัติ
                  </p>
                </div>
                <ActionButton
                  onClick={() => setShowScanner(true)}
                  className="shrink-0 !bg-[#df8d2d] !text-white hover:!bg-[#c97b20]"
                >

สแกน QR เช็กอิน



)}
{[
[UserRound, 'ผู้จอง', booking.student.name],
[
CalendarCheck,
'ระดับชั้น',
${booking.student.grade}/${booking.student.room} • ${booking.student.studentId},
],
[Clock3, 'รอบและเวลา', ${booking.slot.round} • ${booking.slot.time}],
[
MapPin,
'โต๊ะและที่นั่ง',
booking.seat.zone === 'C'
? โซน C • ${booking.seat.seats ?.map((item) => ${item.table} ${item.seat}) .join(', ')}
: โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table} • จองทั้งโต๊ะ,
],
].map(([Icon, label, value]) => {
const ItemIcon = Icon as typeof UserRound
return (
<div key={label as string} className="rounded-2xl bg-[#f6f8f4] p-4">
{label as string}
{value as string}
)
})}

จัดการการจอง
เมื่อเดินมาถึงโต๊ะแล้ว ให้กดปุ่มสแกน QR Code ประจำโต๊ะเพื่อยืนยันสิทธิ์เข้าใช้งาน
{!booking.checkedIn && (
<button
type="button"
onClick={() => setShowScanner(true)}
className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3 font-bold text-white transition hover:bg-[#123d2b]"
>

สแกน QR Code ที่โต๊ะ

)}
<button
type="button"
onClick={() => setShowCancel(true)}
className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4c9c4] px-4 py-3 font-bold text-[#a04538] transition hover:bg-[#fff4f2]"
>

ยกเลิกการจอง
<button
type="button"
onClick={() => navigate('/')}
className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#547060] hover:bg-[#f4f7f2]"
>

กลับหน้าแรก


{/* หน้าต่างสแกน QR Code ประจำโต๊ะ */}
{showScanner && (








เช็กอินที่โต๊ะ {booking.seat.table}
ส่องกล้องไปที่ QR Code บนโต๊ะของคุณ
<button
type="button"
onClick={() => setShowScanner(false)}
className="rounded-lg p-2 text-[#6a7e70] hover:bg-[#f2f5f0]"
>


หรือกรอกรหัสโต๊ะที่เขียนกำกับใต้ป้าย QR Code (เช่น {booking.seat.table})
<input
type="text"
value={manualTableInput}
onChange={(e) => setManualTableInput(e.target.value)}
placeholder={กรอกรหัสโต๊ะ เช่น ${booking.seat.table}}
className="field-input flex-1 uppercase"
/>

ยืนยัน





)}
{/* หน้าต่างยืนยันการยกเลิก */}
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
