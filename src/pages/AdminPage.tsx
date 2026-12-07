import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, Lock, Printer, QrCode, RefreshCw, ShieldCheck, Trash2, Users, XCircle } from 'lucide-react'
import { createClient } from '@supabase/supabase-js'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'

const pid = 'rrqmfmkuozaaxwyyxwvh'
const supabase = createClient('https://' + pid + '.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycW1mbWt1b3phYXh3eXl4d3ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMDI1NzMsImV4cCI6MjExMTY3ODU3M30.QnVZ2T8eL_pwSwWDTv-qUg9bgqDWSFyhAuTvcZZ9sD4')

type BookingLog = {
  booking_code: string; student_name: string; grade: string; room: string; student_id: string
  round_name: string; time_range: string; zone: string; table_code: string; seat_detail: string
  status: string; checked_in_at: string | null; created_at: string
}

const ADMIN_PIN = '2569'
const SITE_URL = ['https://', 'smart-canteen-booking.github.io/', 'Canteen-Table-Reservation-Website/'].join('')
const ALL_TABLES = [
  ...Array.from({ length: 16 }, (_, i) => ({ zone: 'A', code: `A${String(i + 1).padStart(2, '0')}` })),
  ...Array.from({ length: 12 }, (_, i) => ({ zone: 'B', code: `B${String(i + 1).padStart(2, '0')}` })),
  ...Array.from({ length: 8 }, (_, i) => ({ zone: 'C', code: `C${String(i + 1).padStart(2, '0')}` })),
]

function QrBox({ value, filename }: { value: string; filename: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let active = true
    const buildQr = async () => {
      const win = window as unknown as Record<string, unknown>
      if (!win.QRCode) {
        await new Promise<void>((res) => {
          const s = document.createElement('script')
          s.src = ['https://', 'cdn.jsdelivr.net/npm/', 'qrcode@1.5.1/build/', 'qrcode.min.js'].join('')
          s.onload = () => res()
          document.head.appendChild(s)
        })
      }
      const QRCode = win.QRCode as { toDataURL: (t: string, o: unknown) => Promise<string> }
      if (QRCode && active) {
        const url = await QRCode.toDataURL(value, { width: 320, margin: 2 })
        setSrc(url)
      }
    }
    buildQr()
    return () => { active = false }
  }, [value])

  if (!src) return <div className="my-3 grid size-36 place-items-center rounded-lg bg-[#f5f8f3] text-xs text-[#718477]">กำลังสร้าง...</div>
  return (
    <div className="my-2 flex flex-col items-center">
      <img src={src} alt={filename} className="size-36 rounded-lg border p-1" />
      <a href={src} download={`${filename}.png`} className="mt-2 rounded-lg bg-[#eef5eb] px-3 py-1 text-[11px] font-bold text-[#174e37] hover:bg-[#dcebd7]">
        บันทึกรูปภาพ
      </a>
    </div>
  )
}

export function AdminPage() {
  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [logs, setLogs] = useState<BookingLog[]>([])
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'logs' | 'qr'>('logs')

  const fetchLogs = async () => {
    setLoading(true)
    const { data } = await supabase.from('canteen_logs').select('*').order('created_at', { ascending: false })
    if (data) setLogs(data as BookingLog[])
    setLoading(false)
  }
    useEffect(() => {
    if (!unlocked) return
    fetchLogs()
    const channel = supabase
      .channel('canteen-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_logs' }, () => {
        fetchLogs()
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [unlocked])

  const clearAllLogs = async () => {
    if (!window.confirm('ยืนยันล้างข้อมูลการจองทั้งหมดใช่หรือไม่?')) return
    await supabase.from('canteen_logs').delete().neq('booking_code', '')
    fetchLogs()
  }

  if (!unlocked) {
    return (
      <AppShell backTo="/" showSteps={false}>
        <div className="mx-auto grid min-h-[65vh] max-w-md place-items-center">
          <div className="w-full rounded-[28px] border border-[#d8e3d5] bg-white p-8 text-center shadow-lg">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eef5eb] text-[#174e37]"><Lock size={26} /></span>
            <h1 className="mt-5 text-2xl font-black">สำหรับเจ้าของระบบ</h1>
            <p className="mt-2 text-sm text-[#6a7e70]">กรอกรหัสผ่านผู้ดูแลเพื่อดูรายชื่อผู้จองและพิมพ์ป้าย QR Code</p>
            <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="กรอกรหัสผ่านแอดมิน" className="field-input mt-5 text-center text-lg tracking-widest" />
            {pinError && <p className="mt-3 text-sm font-bold text-[#b44536]">{pinError}</p>}
            <ActionButton onClick={() => (pin === ADMIN_PIN ? setUnlocked(true) : setPinError('รหัสผ่านไม่ถูกต้อง'))} className="mt-5 w-full">เข้าสู่ระบบแอดมิน</ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  const checkedCount = logs.filter((l) => l.status === 'checked_in').length
  const pendingCount = logs.filter((l) => l.status === 'pending').length
  return (
    <AppShell backTo="/" showSteps={false}>
      <PageHeading
        eyebrow="ADMIN DASHBOARD"
        title="จัดการระบบและป้าย QR Code"
        description="ตรวจสอบรายชื่อนักเรียนที่จองโต๊ะ และสั่งพิมพ์ป้าย QR Code ประจำโต๊ะทุกโซน"
        aside={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab(tab === 'logs' ? 'qr' : 'logs')} className="inline-flex items-center gap-2 rounded-xl bg-[#174e37] px-4 py-2.5 text-sm font-bold text-white">
              <QrCode size={16} />
              {tab === 'logs' ? 'ดูป้าย QR Code ทุกโต๊ะ' : 'กลับไปดูรายชื่อคนจอง'}
            </button>
            {tab === 'logs' ? (
              <>
                <button type="button" onClick={fetchLogs} className="inline-flex items-center gap-2 rounded-xl border border-[#d9e3d6] bg-white px-4 py-2.5 text-sm font-bold text-[#174e37]">
                  <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> รีเฟรช
                </button>
                <button type="button" onClick={clearAllLogs} className="inline-flex items-center gap-2 rounded-xl bg-[#fff0ed] px-4 py-2.5 text-sm font-bold text-[#a04538]">
                  <Trash2 size={16} /> ล้างข้อมูล
                </button>
              </>
            ) : (
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-[#df8d2d] px-4 py-2.5 text-sm font-bold text-white">
                <Printer size={16} /> สั่งพิมพ์ป้ายทั้งหมด
              </button>
            )}
          </div>
        }
      />

      {tab === 'qr' ? (
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-col items-center rounded-[24px] border-2 border-[#174e37] bg-white p-6 text-center sm:flex-row sm:text-left">
                       <QrBox value={SITE_URL} filename="QR-เข้าเว็บจองโรงอาหาร" />
            <div className="mt-4 sm:ml-6 sm:mt-0">
              <span className="rounded-full bg-[#e8f2e8] px-3 py-1 text-xs font-black text-[#174e37]">สำหรับติดหน้าโรงอาหาร</span>
              <h2 className="mt-2 text-2xl font-black text-[#153a2a]">QR Code เข้าเว็บจองโต๊ะโรงอาหาร</h2>
              <p className="mt-1 text-sm text-[#5e7566]">สแกนเพื่อเปิดหน้าเว็บไซต์จองที่นั่งล่วงหน้า (รองรับทั้งมือถือและ iPad)</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {ALL_TABLES.map((t) => (
              <div key={t.code} className="flex flex-col items-center rounded-2xl border border-[#d9e4d7] bg-white p-4 text-center">
                <span className="rounded-full bg-[#f5f8f3] px-3 py-0.5 text-xs font-bold text-[#5e7566]">โซน {t.zone}</span>
                <p className="mt-1 text-xl font-black text-[#174e37]">โต๊ะ {t.code}</p>
                           <QrBox value={`${SITE_URL}?checkin=${t.code}`} filename={`QR-โต๊ะ-${t.code}`} />
                <p className="text-[11px] font-bold text-[#b96d18]">สแกนเช็กอินภายใน 5 นาที</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="mx-auto mb-6 grid max-w-5xl grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#dce6d8] bg-white p-4"><Users size={20} className="mb-2 text-[#174e37]" /><p className="text-xs text-[#718477]">รายการจองทั้งหมด</p><p className="text-2xl font-black">{logs.length}</p></div>
            <div className="rounded-2xl border border-[#dce6d8] bg-white p-4"><ShieldCheck size={20} className="mb-2 text-[#237044]" /><p className="text-xs text-[#718477]">สแกนถึงโต๊ะแล้ว</p><p className="text-2xl font-black text-[#237044]">{checkedCount}</p></div>
            <div className="rounded-2xl border border-[#dce6d8] bg-white p-4"><Clock3 size={20} className="mb-2 text-[#df8d2d]" /><p className="text-xs text-[#718477]">รอเช็กอิน (5 นาที)</p><p className="text-2xl font-black text-[#df8d2d]">{pendingCount}</p></div>
          </div>
          <div className="mx-auto max-w-5xl space-y-3">
            {logs.length === 0 ? (
              <div className="rounded-[24px] border border-[#d9e4d7] bg-white p-10 text-center text-[#718477]">ยังไม่มีรายการจองในระบบ</div>
            ) : (
              logs.map((item) => (
                <div key={item.booking_code} className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#d9e4d7] bg-white p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-black text-[#153a2a]">{item.student_name} <span className="text-xs font-bold text-[#718477]">({item.grade}/{item.room} • รหัส {item.student_id})</span></p>
                    <p className="mt-1 text-sm font-bold text-[#174e37]">โซน {item.zone} • โต๊ะ {item.table_code} <span className="font-normal text-[#718477]">({item.seat_detail})</span></p>
                    <p className="mt-0.5 text-xs text-[#829087]">{item.round_name} • {item.time_range} • รหัสจอง {item.booking_code}</p>
                  </div>
                  <div>
                    {item.status === 'checked_in' && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dff0e2] px-3.5 py-1.5 text-xs font-black text-[#237044]"><CheckCircle2 size={15} /> ถึงโต๊ะแล้ว ({item.checked_in_at} น.)</span>}
                    {item.status === 'pending' && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff3dc] px-3.5 py-1.5 text-xs font-black text-[#9a5b13]"><Clock3 size={15} /> รอสแกนเช็กอิน</span>}
                    {(item.status === 'expired' || item.status === 'cancelled') && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0ed] px-3.5 py-1.5 text-xs font-black text-[#a04538]"><XCircle size={15} /> {item.status === 'expired' ? 'หมดเวลา 5 นาที' : 'ยกเลิกแล้ว'}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </AppShell>
  )
}

