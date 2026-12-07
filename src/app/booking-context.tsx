import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, Lock, RefreshCw, ShieldCheck, Trash2, Users, XCircle } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { supabase } from '../utils/supabaseClient'

type BookingLog = {
  booking_code: string
  student_name: string
  grade: string
  room: string
  student_id: string
  round_name: string
  time_range: string
  zone: string
  table_code: string
  seat_detail: string
  status: string
  checked_in_at: string | null
  created_at: string
}

const ADMIN_PIN = '1234'

export function AdminPage() {
  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [logs, setLogs] = useState<BookingLog[]>([])
  const [loading, setLoading] = useState(false)

  const fetchLogs = async () => {
    setLoading(true)
    const { data } = await supabase.from('canteen_logs').select('*').order('created_at', { ascending: false })
    if (data) setLogs(data as BookingLog[])
    setLoading(false)
  }

  useEffect(() => {
    if (unlocked) fetchLogs()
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
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eef5eb] text-[#174e37]">
              <Lock size={26} />
            </span>
            <h1 className="mt-5 text-2xl font-black">สำหรับเจ้าของระบบ</h1>
            <p className="mt-2 text-sm text-[#6a7e70]">กรอกรหัสผ่านผู้ดูแลเพื่อดูรายชื่อผู้จองและสถานะเช็กอิน</p>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="กรอกรหัสผ่านแอดมิน"
              className="field-input mt-5 text-center text-lg tracking-widest"
            />
            {pinError && <p className="mt-3 text-sm font-bold text-[#b44536]">{pinError}</p>}
            <ActionButton
              onClick={() => (pin === ADMIN_PIN ? setUnlocked(true) : setPinError('รหัสผ่านไม่ถูกต้อง'))}
              className="mt-5 w-full"
            >
              เข้าสู่ระบบแอดมิน
            </ActionButton>
          </div>
        </div>
      </AppShell>
    )
  }

  const checkedCount = logs.filter((l) => l.status === 'checked_in').length
  const pendingCount = logs.filter((l) => l.status === 'pending').length

