import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock3, ImagePlus, MapPin, QrCode, RotateCcw, ScanLine, TicketCheck, Trash2, UserRound, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking } from '../app/booking-context'

export function MyBookingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const booking = useBooking()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [showCancel, setShowCancel] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [camError, setCamError] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(300)
  const hasBooking = Boolean(booking.confirmed && booking.slot && booking.seat)

  useEffect(() => {
    if (!hasBooking || booking.checkedIn || !booking.expiresAt) return
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((booking.expiresAt! - Date.now()) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [hasBooking, booking.checkedIn, booking.expiresAt])

  useEffect(() => {
    const qrParam = searchParams.get('checkin') || searchParams.get('table')
    if (qrParam && hasBooking && !booking.checkedIn) {
      setFeedback(booking.checkInTable(qrParam))
      searchParams.delete('checkin')
      searchParams.delete('table')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, hasBooking, booking.checkedIn])
  const loadQrLib = async () => {
    const win = window as unknown as Record<string, unknown>
    if (!win.Html5Qrcode) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script')
        s.src = ['https://', 'https://unpkg.com', 'html5-qrcode@2.3.8/', 'html5-qrcode.min.js'].join('')
        s.onload = () => resolve()
        s.onerror = () => reject()
        document.head.appendChild(s)
      })
    }
    return win.Html5Qrcode as new (id: string) => {
      start: (cfg: unknown, opt: unknown, onOk: (txt: string) => void) => Promise<void>
      stop: () => Promise<void>
      scanFile: (file: File, showImage: boolean) => Promise<string>
    }
  }

  useEffect(() => {
    if (!showScanner) return
    setCamError('')
    let scannerInstance: { stop: () => Promise<void> } | null = null
    let cancelled = false

    const startQrCamera = async () => {
      try {
        const Html5Qrcode = await loadQrLib()
        if (cancelled) return
        const qr = new Html5Qrcode('canteen-qr-reader')
        scannerInstance = qr
        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 210, height: 210 } },
          (decodedText) => {
            const res = booking.checkInTable(decodedText)
            setFeedback(res)
            setShowScanner(false)
          }
        )
      } catch {
        setCamError('ไม่สามารถเปิดกล้องสดในหน้านี้ได้ กรุณากดปุ่มสีเขียวด้านล่างเพื่อถ่ายรูปหรือเลือกรูป QR Code แทน')
      }
    }

    startQrCamera()
    return () => {
      cancelled = true
      if (scannerInstance) scannerInstance.stop().catch(() => {})
    }
  }, [showScanner])

  const handleScanImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const Html5Qrcode = await loadQrLib()
      const qr = new Html5Qrcode('canteen-qr-file-temp')
      const decodedText = await qr.scanFile(file, false)
      const res = booking.checkInTable(decodedText)
      setFeedback(res)
      setShowScanner(false)
    } catch {
      setCamError('อ่าน QR Code จากรูปไม่ได้ กรุณาถ่ายรูปให้เห็นกรอบ QR Code ชัด ๆ แล้วลองใหม่')
    }
    e.target.value = ''
  }

  const formatTime = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
  if (!hasBooking || !booking.slot || !booking.seat) {
    return (
      <AppShell backTo="/" showSteps={false}>
        <div className="mx-auto grid min-h-[65vh] max-w-xl place-items-center text-center">
          <div>
            <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#e8f2e8] text-[#145c3d]">
              {booking.lastExpiredNotice ? <AlertTriangle size={36} className="text-[#b44536]" /> : <CalendarCheck size={36} />}
            </span>
            <h1 className="mt-6 text-3xl font-black">{booking.lastExpiredNotice ? 'หมดเวลาเช็กอิน 5 นาที' : 'ยังไม่มีรายการจอง'}</h1>
            <p className="mt-3 leading-7 text-[#6a7e70]">
              {booking.lastExpiredNotice ? 'ระบบยกเลิกการจองอัตโนมัติและระงับสิทธิ์ 24 ชั่วโมง' : 'เริ่มเลือกรอบพักและที่นั่งที่ต้องการ ระบบจะแสดงรายละเอียดที่หน้านี้'}
            </p>
            <ActionButton onClick={() => { booking.clearExpiredNotice(); navigate('/') }} className="mt-7">กลับหน้าแรก</ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  const seatText = booking.seat.zone === 'C'
    ? `โซน C • ${booking.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || ''}`
    : `โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table} • จองทั้งโต๊ะ`

  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="MY BOOKING"
        title="รายการจองของฉัน"
        description="เมื่อเดินมาถึงโต๊ะแล้ว สแกน QR Code ประจำโต๊ะภายใน 5 นาที"
        aside={
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black ${booking.checkedIn ? 'bg-[#dff0e2] text-[#237044]' : 'bg-[#fff3dc] text-[#9a5b13]'}`}>
            {booking.checkedIn ? `เช็กอินสำเร็จ (${booking.checkedInAt} น.)` : `รอเช็กอิน • เหลือ ${formatTime(secondsLeft)}`}
          </span>
        }
      />
      {feedback && (
        <div className={`mx-auto mb-6 flex max-w-5xl items-center justify-between rounded-2xl border px-5 py-4 text-sm font-bold ${feedback.ok ? 'border-[#b8dec2] bg-[#eaf7ed] text-[#1f633b]' : 'border-[#e7b8b0] bg-[#fff3f1] text-[#8f3326]'}`}>
          <div className="flex items-center gap-3">{feedback.ok ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}<span>{feedback.message}</span></div>
          <button type="button" onClick={() => setFeedback(null)}><X size={16} /></button>
        </div>
      )}
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-[24px] border border-[#d9e4d7] bg-white">
          <div className="flex items-center justify-between bg-[#174e37] px-6 py-5 text-white">
            <div><p className="text-xs font-bold text-[#bcd3c5]">หมายเลขการจอง</p><p className="mt-1 text-xl font-black">{booking.bookingCode}</p></div>
            <TicketCheck size={34} className="text-[#e5ad64]" />
          </div>
          <div className="p-6">
            {!booking.checkedIn && (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f2d5a7] bg-[#fff9ef] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-[#b96d18]">กรุณาสแกน QR Code ที่โต๊ะภายใน 5 นาที</p>
                  <p className="mt-1 text-3xl font-black text-[#8a4b08]">{formatTime(secondsLeft)} นาที</p>
                  <p className="mt-1 text-xs text-[#8f6738]">หากไม่สแกนที่โต๊ะ {booking.seat.table} ภายในเวลา ระบบจะยกเลิกอัตโนมัติ</p>
                </div>
                <ActionButton onClick={() => setShowScanner(true)} className="!bg-[#df8d2d] !text-white"><ScanLine size={18} />สแกน QR เช็กอิน</ActionButton>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><UserRound size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">ผู้จอง</p><p className="font-black">{booking.student.name}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><CalendarCheck size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">ระดับชั้น</p><p className="font-black">{booking.student.grade}/{booking.student.room} • {booking.student.studentId}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><Clock3 size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">รอบและเวลา</p><p className="font-black">{booking.slot.round} • {booking.slot.time}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><MapPin size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">โต๊ะและที่นั่ง</p><p className="font-black">{seatText}</p></div>
            </div>
          </div>
        </section>
        <aside className="h-fit rounded-[24px] border border-[#d9e4d7] bg-white p-6">
          <h2 className="font-black">จัดการการจอง</h2>
          {!booking.checkedIn && (
            <button type="button" onClick={() => setShowScanner(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3 font-bold text-white"><QrCode size={18} />สแกน QR Code ที่โต๊ะ</button>
          )}
          <button type="button" onClick={() => setShowCancel(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4c9c4] px-4 py-3 font-bold text-[#a04538]"><Trash2 size={17} />ยกเลิกการจอง</button>
          <button type="button" onClick={() => navigate('/')} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#547060]"><RotateCcw size={16} />กลับหน้าแรก</button>
        </aside>
      </div>
      {showScanner && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/75 p-5">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">สแกน QR Code โต๊ะ {booking.seat.table}</h2>
              <button type="button" onClick={() => setShowScanner(false)}><X size={20} /></button>
            </div>
            <div id="canteen-qr-reader" className="min-h-[180px] overflow-hidden rounded-2xl bg-black" />
            <div id="canteen-qr-file-temp" className="hidden" />
            {camError && <p className="mt-3 rounded-xl bg-[#fff3dc] p-3 text-xs font-bold text-[#8a4b08]">{camError}</p>}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleScanImageFile} style={{ display: 'none' }} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3.5 text-sm font-bold text-white"
            >
              <ImagePlus size={18} /> ถ่ายรูป / เลือกรูป QR Code
            </button>
          </div>
        </div>
      )}
      {showCancel && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/45 p-5">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6">
            <h2 className="text-xl font-black">ยืนยันการยกเลิก?</h2>
            <p className="mt-2 text-sm text-[#6a7e70]">ที่นั่งของคุณจะถูกคืนเข้าสู่ระบบ</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setShowCancel(false)} className="rounded-xl border px-4 py-3 font-bold">เก็บรายการไว้</button>
              <button type="button" onClick={() => { booking.cancelBooking(); setShowCancel(false) }} className="rounded-xl bg-[#a8483b] px-4 py-3 font-bold text-white">ยืนยันการยกเลิก</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock3, ImagePlus, MapPin, QrCode, RotateCcw, ScanLine, TicketCheck, Trash2, UserRound, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking } from '../app/booking-context'

export function MyBookingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const booking = useBooking()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [showCancel, setShowCancel] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [camError, setCamError] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(300)
  const hasBooking = Boolean(booking.confirmed && booking.slot && booking.seat)

  useEffect(() => {
    if (!hasBooking || booking.checkedIn || !booking.expiresAt) return
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((booking.expiresAt! - Date.now()) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [hasBooking, booking.checkedIn, booking.expiresAt])

  useEffect(() => {
    const qrParam = searchParams.get('checkin') || searchParams.get('table')
    if (qrParam && hasBooking && !booking.checkedIn) {
      setFeedback(booking.checkInTable(qrParam))
      searchParams.delete('checkin')
      searchParams.delete('table')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, hasBooking, booking.checkedIn])
  const loadQrLib = async () => {
    const win = window as unknown as Record<string, unknown>
    if (!win.Html5Qrcode) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script')
        s.src = ['https://', 'https://unpkg.com', 'html5-qrcode@2.3.8/', 'html5-qrcode.min.js'].join('')
        s.onload = () => resolve()
        s.onerror = () => reject()
        document.head.appendChild(s)
      })
    }
    return win.Html5Qrcode as new (id: string) => {
      start: (cfg: unknown, opt: unknown, onOk: (txt: string) => void) => Promise<void>
      stop: () => Promise<void>
      scanFile: (file: File, showImage: boolean) => Promise<string>
    }
  }

  useEffect(() => {
    if (!showScanner) return
    setCamError('')
    let scannerInstance: { stop: () => Promise<void> } | null = null
    let cancelled = false

    const startQrCamera = async () => {
      try {
        const Html5Qrcode = await loadQrLib()
        if (cancelled) return
        const qr = new Html5Qrcode('canteen-qr-reader')
        scannerInstance = qr
        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 210, height: 210 } },
          (decodedText) => {
            const res = booking.checkInTable(decodedText)
            setFeedback(res)
            setShowScanner(false)
          }
        )
      } catch {
        setCamError('ไม่สามารถเปิดกล้องสดในหน้านี้ได้ กรุณากดปุ่มสีเขียวด้านล่างเพื่อถ่ายรูปหรือเลือกรูป QR Code แทน')
      }
    }

    startQrCamera()
    return () => {
      cancelled = true
      if (scannerInstance) scannerInstance.stop().catch(() => {})
    }
  }, [showScanner])

  const handleScanImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const Html5Qrcode = await loadQrLib()
      const qr = new Html5Qrcode('canteen-qr-file-temp')
      const decodedText = await qr.scanFile(file, false)
      const res = booking.checkInTable(decodedText)
      setFeedback(res)
      setShowScanner(false)
    } catch {
      setCamError('อ่าน QR Code จากรูปไม่ได้ กรุณาถ่ายรูปให้เห็นกรอบ QR Code ชัด ๆ แล้วลองใหม่')
    }
    e.target.value = ''
  }

  const formatTime = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
  if (!hasBooking || !booking.slot || !booking.seat) {
    return (
      <AppShell backTo="/" showSteps={false}>
        <div className="mx-auto grid min-h-[65vh] max-w-xl place-items-center text-center">
          <div>
            <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#e8f2e8] text-[#145c3d]">
              {booking.lastExpiredNotice ? <AlertTriangle size={36} className="text-[#b44536]" /> : <CalendarCheck size={36} />}
            </span>
            <h1 className="mt-6 text-3xl font-black">{booking.lastExpiredNotice ? 'หมดเวลาเช็กอิน 5 นาที' : 'ยังไม่มีรายการจอง'}</h1>
            <p className="mt-3 leading-7 text-[#6a7e70]">
              {booking.lastExpiredNotice ? 'ระบบยกเลิกการจองอัตโนมัติและระงับสิทธิ์ 24 ชั่วโมง' : 'เริ่มเลือกรอบพักและที่นั่งที่ต้องการ ระบบจะแสดงรายละเอียดที่หน้านี้'}
            </p>
            <ActionButton onClick={() => { booking.clearExpiredNotice(); navigate('/') }} className="mt-7">กลับหน้าแรก</ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  const seatText = booking.seat.zone === 'C'
    ? `โซน C • ${booking.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || ''}`
    : `โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table} • จองทั้งโต๊ะ`

  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="MY BOOKING"
        title="รายการจองของฉัน"
        description="เมื่อเดินมาถึงโต๊ะแล้ว สแกน QR Code ประจำโต๊ะภายใน 5 นาที"
        aside={
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black ${booking.checkedIn ? 'bg-[#dff0e2] text-[#237044]' : 'bg-[#fff3dc] text-[#9a5b13]'}`}>
            {booking.checkedIn ? `เช็กอินสำเร็จ (${booking.checkedInAt} น.)` : `รอเช็กอิน • เหลือ ${formatTime(secondsLeft)}`}
          </span>
        }
      />
      {feedback && (
        <div className={`mx-auto mb-6 flex max-w-5xl items-center justify-between rounded-2xl border px-5 py-4 text-sm font-bold ${feedback.ok ? 'border-[#b8dec2] bg-[#eaf7ed] text-[#1f633b]' : 'border-[#e7b8b0] bg-[#fff3f1] text-[#8f3326]'}`}>
          <div className="flex items-center gap-3">{feedback.ok ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}<span>{feedback.message}</span></div>
          <button type="button" onClick={() => setFeedback(null)}><X size={16} /></button>
        </div>
      )}
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-[24px] border border-[#d9e4d7] bg-white">
          <div className="flex items-center justify-between bg-[#174e37] px-6 py-5 text-white">
            <div><p className="text-xs font-bold text-[#bcd3c5]">หมายเลขการจอง</p><p className="mt-1 text-xl font-black">{booking.bookingCode}</p></div>
            <TicketCheck size={34} className="text-[#e5ad64]" />
          </div>
          <div className="p-6">
            {!booking.checkedIn && (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f2d5a7] bg-[#fff9ef] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-[#b96d18]">กรุณาสแกน QR Code ที่โต๊ะภายใน 5 นาที</p>
                  <p className="mt-1 text-3xl font-black text-[#8a4b08]">{formatTime(secondsLeft)} นาที</p>
                  <p className="mt-1 text-xs text-[#8f6738]">หากไม่สแกนที่โต๊ะ {booking.seat.table} ภายในเวลา ระบบจะยกเลิกอัตโนมัติ</p>
                </div>
                <ActionButton onClick={() => setShowScanner(true)} className="!bg-[#df8d2d] !text-white"><ScanLine size={18} />สแกน QR เช็กอิน</ActionButton>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><UserRound size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">ผู้จอง</p><p className="font-black">{booking.student.name}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><CalendarCheck size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">ระดับชั้น</p><p className="font-black">{booking.student.grade}/{booking.student.room} • {booking.student.studentId}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><Clock3 size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">รอบและเวลา</p><p className="font-black">{booking.slot.round} • {booking.slot.time}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><MapPin size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">โต๊ะและที่นั่ง</p><p className="font-black">{seatText}</p></div>
            </div>
          </div>
        </section>
        <aside className="h-fit rounded-[24px] border border-[#d9e4d7] bg-white p-6">
          <h2 className="font-black">จัดการการจอง</h2>
          {!booking.checkedIn && (
            <button type="button" onClick={() => setShowScanner(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3 font-bold text-white"><QrCode size={18} />สแกน QR Code ที่โต๊ะ</button>
          )}
          <button type="button" onClick={() => setShowCancel(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4c9c4] px-4 py-3 font-bold text-[#a04538]"><Trash2 size={17} />ยกเลิกการจอง</button>
          <button type="button" onClick={() => navigate('/')} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#547060]"><RotateCcw size={16} />กลับหน้าแรก</button>
        </aside>
      </div>
      {showScanner && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/75 p-5">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">สแกน QR Code โต๊ะ {booking.seat.table}</h2>
              <button type="button" onClick={() => setShowScanner(false)}><X size={20} /></button>
            </div>
            <div id="canteen-qr-reader" className="min-h-[180px] overflow-hidden rounded-2xl bg-black" />
            <div id="canteen-qr-file-temp" className="hidden" />
            {camError && <p className="mt-3 rounded-xl bg-[#fff3dc] p-3 text-xs font-bold text-[#8a4b08]">{camError}</p>}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleScanImageFile} style={{ display: 'none' }} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3.5 text-sm font-bold text-white"
            >
              <ImagePlus size={18} /> ถ่ายรูป / เลือกรูป QR Code
            </button>
          </div>
        </div>
      )}
      {showCancel && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/45 p-5">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6">
            <h2 className="text-xl font-black">ยืนยันการยกเลิก?</h2>
            <p className="mt-2 text-sm text-[#6a7e70]">ที่นั่งของคุณจะถูกคืนเข้าสู่ระบบ</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setShowCancel(false)} className="rounded-xl border px-4 py-3 font-bold">เก็บรายการไว้</button>
              <button type="button" onClick={() => { booking.cancelBooking(); setShowCancel(false) }} className="rounded-xl bg-[#a8483b] px-4 py-3 font-bold text-white">ยืนยันการยกเลิก</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock3, ImagePlus, MapPin, QrCode, RotateCcw, ScanLine, TicketCheck, Trash2, UserRound, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking } from '../app/booking-context'

export function MyBookingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const booking = useBooking()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [showCancel, setShowCancel] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [camError, setCamError] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(300)
  const hasBooking = Boolean(booking.confirmed && booking.slot && booking.seat)

  useEffect(() => {
    if (!hasBooking || booking.checkedIn || !booking.expiresAt) return
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((booking.expiresAt! - Date.now()) / 1000)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [hasBooking, booking.checkedIn, booking.expiresAt])

  useEffect(() => {
    const qrParam = searchParams.get('checkin') || searchParams.get('table')
    if (qrParam && hasBooking && !booking.checkedIn) {
      setFeedback(booking.checkInTable(qrParam))
      searchParams.delete('checkin')
      searchParams.delete('table')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, hasBooking, booking.checkedIn])
  const loadQrLib = async () => {
    const win = window as unknown as Record<string, unknown>
    if (!win.Html5Qrcode) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script')
        s.src = ['https://', 'https://unpkg.com', 'html5-qrcode@2.3.8/', 'html5-qrcode.min.js'].join('')
        s.onload = () => resolve()
        s.onerror = () => reject()
        document.head.appendChild(s)
      })
    }
    return win.Html5Qrcode as new (id: string) => {
      start: (cfg: unknown, opt: unknown, onOk: (txt: string) => void) => Promise<void>
      stop: () => Promise<void>
      scanFile: (file: File, showImage: boolean) => Promise<string>
    }
  }

  useEffect(() => {
    if (!showScanner) return
    setCamError('')
    let scannerInstance: { stop: () => Promise<void> } | null = null
    let cancelled = false

    const startQrCamera = async () => {
      try {
        const Html5Qrcode = await loadQrLib()
        if (cancelled) return
        const qr = new Html5Qrcode('canteen-qr-reader')
        scannerInstance = qr
        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 210, height: 210 } },
          (decodedText) => {
            const res = booking.checkInTable(decodedText)
            setFeedback(res)
            setShowScanner(false)
          }
        )
      } catch {
        setCamError('ไม่สามารถเปิดกล้องสดในหน้านี้ได้ กรุณากดปุ่มสีเขียวด้านล่างเพื่อถ่ายรูปหรือเลือกรูป QR Code แทน')
      }
    }

    startQrCamera()
    return () => {
      cancelled = true
      if (scannerInstance) scannerInstance.stop().catch(() => {})
    }
  }, [showScanner])

  const handleScanImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const Html5Qrcode = await loadQrLib()
      const qr = new Html5Qrcode('canteen-qr-file-temp')
      const decodedText = await qr.scanFile(file, false)
      const res = booking.checkInTable(decodedText)
      setFeedback(res)
      setShowScanner(false)
    } catch {
      setCamError('อ่าน QR Code จากรูปไม่ได้ กรุณาถ่ายรูปให้เห็นกรอบ QR Code ชัด ๆ แล้วลองใหม่')
    }
    e.target.value = ''
  }

  const formatTime = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
  if (!hasBooking || !booking.slot || !booking.seat) {
    return (
      <AppShell backTo="/" showSteps={false}>
        <div className="mx-auto grid min-h-[65vh] max-w-xl place-items-center text-center">
          <div>
            <span className="mx-auto grid size-20 place-items-center rounded-[24px] bg-[#e8f2e8] text-[#145c3d]">
              {booking.lastExpiredNotice ? <AlertTriangle size={36} className="text-[#b44536]" /> : <CalendarCheck size={36} />}
            </span>
            <h1 className="mt-6 text-3xl font-black">{booking.lastExpiredNotice ? 'หมดเวลาเช็กอิน 5 นาที' : 'ยังไม่มีรายการจอง'}</h1>
            <p className="mt-3 leading-7 text-[#6a7e70]">
              {booking.lastExpiredNotice ? 'ระบบยกเลิกการจองอัตโนมัติและระงับสิทธิ์ 24 ชั่วโมง' : 'เริ่มเลือกรอบพักและที่นั่งที่ต้องการ ระบบจะแสดงรายละเอียดที่หน้านี้'}
            </p>
            <ActionButton onClick={() => { booking.clearExpiredNotice(); navigate('/') }} className="mt-7">กลับหน้าแรก</ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  const seatText = booking.seat.zone === 'C'
    ? `โซน C • ${booking.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || ''}`
    : `โซน ${booking.seat.zone} • โต๊ะ ${booking.seat.table} • จองทั้งโต๊ะ`

  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="MY BOOKING"
        title="รายการจองของฉัน"
        description="เมื่อเดินมาถึงโต๊ะแล้ว สแกน QR Code ประจำโต๊ะภายใน 5 นาที"
        aside={
          <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black ${booking.checkedIn ? 'bg-[#dff0e2] text-[#237044]' : 'bg-[#fff3dc] text-[#9a5b13]'}`}>
            {booking.checkedIn ? `เช็กอินสำเร็จ (${booking.checkedInAt} น.)` : `รอเช็กอิน • เหลือ ${formatTime(secondsLeft)}`}
          </span>
        }
      />
      {feedback && (
        <div className={`mx-auto mb-6 flex max-w-5xl items-center justify-between rounded-2xl border px-5 py-4 text-sm font-bold ${feedback.ok ? 'border-[#b8dec2] bg-[#eaf7ed] text-[#1f633b]' : 'border-[#e7b8b0] bg-[#fff3f1] text-[#8f3326]'}`}>
          <div className="flex items-center gap-3">{feedback.ok ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}<span>{feedback.message}</span></div>
          <button type="button" onClick={() => setFeedback(null)}><X size={16} /></button>
        </div>
      )}
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-[24px] border border-[#d9e4d7] bg-white">
          <div className="flex items-center justify-between bg-[#174e37] px-6 py-5 text-white">
            <div><p className="text-xs font-bold text-[#bcd3c5]">หมายเลขการจอง</p><p className="mt-1 text-xl font-black">{booking.bookingCode}</p></div>
            <TicketCheck size={34} className="text-[#e5ad64]" />
          </div>
          <div className="p-6">
            {!booking.checkedIn && (
              <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f2d5a7] bg-[#fff9ef] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-[#b96d18]">กรุณาสแกน QR Code ที่โต๊ะภายใน 5 นาที</p>
                  <p className="mt-1 text-3xl font-black text-[#8a4b08]">{formatTime(secondsLeft)} นาที</p>
                  <p className="mt-1 text-xs text-[#8f6738]">หากไม่สแกนที่โต๊ะ {booking.seat.table} ภายในเวลา ระบบจะยกเลิกอัตโนมัติ</p>
                </div>
                <ActionButton onClick={() => setShowScanner(true)} className="!bg-[#df8d2d] !text-white"><ScanLine size={18} />สแกน QR เช็กอิน</ActionButton>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><UserRound size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">ผู้จอง</p><p className="font-black">{booking.student.name}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><CalendarCheck size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">ระดับชั้น</p><p className="font-black">{booking.student.grade}/{booking.student.room} • {booking.student.studentId}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><Clock3 size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">รอบและเวลา</p><p className="font-black">{booking.slot.round} • {booking.slot.time}</p></div>
              <div className="rounded-2xl bg-[#f6f8f4] p-4"><MapPin size={19} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#829087]">โต๊ะและที่นั่ง</p><p className="font-black">{seatText}</p></div>
            </div>
          </div>
        </section>
        <aside className="h-fit rounded-[24px] border border-[#d9e4d7] bg-white p-6">
          <h2 className="font-black">จัดการการจอง</h2>
          {!booking.checkedIn && (
            <button type="button" onClick={() => setShowScanner(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3 font-bold text-white"><QrCode size={18} />สแกน QR Code ที่โต๊ะ</button>
          )}
          <button type="button" onClick={() => setShowCancel(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#e4c9c4] px-4 py-3 font-bold text-[#a04538]"><Trash2 size={17} />ยกเลิกการจอง</button>
          <button type="button" onClick={() => navigate('/')} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-[#547060]"><RotateCcw size={16} />กลับหน้าแรก</button>
        </aside>
      </div>
      {showScanner && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/75 p-5">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">สแกน QR Code โต๊ะ {booking.seat.table}</h2>
              <button type="button" onClick={() => setShowScanner(false)}><X size={20} /></button>
            </div>
            <div id="canteen-qr-reader" className="min-h-[180px] overflow-hidden rounded-2xl bg-black" />
            <div id="canteen-qr-file-temp" className="hidden" />
            {camError && <p className="mt-3 rounded-xl bg-[#fff3dc] p-3 text-xs font-bold text-[#8a4b08]">{camError}</p>}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleScanImageFile} style={{ display: 'none' }} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174e37] px-4 py-3.5 text-sm font-bold text-white"
            >
              <ImagePlus size={18} /> ถ่ายรูป / เลือกรูป QR Code
            </button>
          </div>
        </div>
      )}
      {showCancel && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#10291f]/45 p-5">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6">
            <h2 className="text-xl font-black">ยืนยันการยกเลิก?</h2>
            <p className="mt-2 text-sm text-[#6a7e70]">ที่นั่งของคุณจะถูกคืนเข้าสู่ระบบ</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setShowCancel(false)} className="rounded-xl border px-4 py-3 font-bold">เก็บรายการไว้</button>
              <button type="button" onClick={() => { booking.cancelBooking(); setShowCancel(false) }} className="rounded-xl bg-[#a8483b] px-4 py-3 font-bold text-white">ยืนยันการยกเลิก</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
