import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@supabase/supabase-js'

const pid = 'rrqmfmkuozaaxwyyxwvh'
const supabase = createClient('https://' + pid + '.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycW1mbWt1b3phYXh3eXl4d3ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMDI1NzMsImV4cCI6MjExMTY3ODU3M30.QnVZ2T8eL_pwSwWDTv-qUg9bgqDWSFyhAuTvcZZ9sD4')

export type Student = { name: string; grade: string; room: string; studentId: string }
export type TimeSlot = { round: string; grade: string; time: string; group: string }
export type SeatChoice = {
  zone: 'A' | 'B' | 'C'
  table: string
  seat?: string
  seats?: Array<{ table: string; seat: string }>
  capacity: number
  type: string
}

type BookingState = {
  student: Student
  slot: TimeSlot | null
  seat: SeatChoice | null
  confirmed: boolean
  bookingCode: string
  expiresAt: number | null
  checkedIn: boolean
  checkedInAt: string | null
  bannedUntil: number | null
  bannedStudentIds: Record<string, number>
  lastExpiredNotice: boolean
}

type BookingContextValue = BookingState & {
  setStudent: (student: Student) => void
  setSlot: (slot: TimeSlot) => void
  setSeat: (seat: SeatChoice) => void
  confirmBooking: () => void
  cancelBooking: () => void
  checkInTable: (scannedTableCode: string) => { ok: boolean; message: string }
  clearExpiredNotice: () => void
}

const initialState: BookingState = {
  student: { name: '', grade: '', room: '', studentId: '' },
  slot: null,
  seat: null,
  confirmed: false,
  bookingCode: '',
  expiresAt: null,
  checkedIn: false,
  checkedInAt: null,
  bannedUntil: null,
  bannedStudentIds: {},
  lastExpiredNotice: false,
}

const STORAGE_KEY = 'smart-canteen-booking-clean-v3'
const CHECKIN_WINDOW_MS = 5 * 60 * 1000
const BAN_DURATION_MS = 24 * 60 * 60 * 1000
const BookingContext = createContext<BookingContextValue | null>(null)
function syncStatusToDb(code: string, status: string, checkedInAt?: string) {
  if (!code) return
  supabase
    .from('canteen_logs')
    .update(checkedInAt ? { status, checked_in_at: checkedInAt } : { status })
    .eq('booking_code', code)
    .then(() => {})
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialState
    const parsed: BookingState = { ...initialState, ...JSON.parse(saved) }
    if (parsed.confirmed && !parsed.checkedIn && parsed.expiresAt && Date.now() >= parsed.expiresAt) {
      const banEnd = Date.now() + BAN_DURATION_MS
      syncStatusToDb(parsed.bookingCode, 'expired')
      return {
        ...parsed,
        slot: null,
        seat: null,
        confirmed: false,
        bookingCode: '',
        expiresAt: null,
        checkedIn: false,
        checkedInAt: null,
        bannedUntil: banEnd,
        bannedStudentIds: parsed.student.studentId ? { ...parsed.bannedStudentIds, [parsed.student.studentId]: banEnd } : parsed.bannedStudentIds,
        lastExpiredNotice: true,
      }
    }
    return parsed
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    if (!state.confirmed || state.checkedIn || !state.expiresAt) return
    const timer = setInterval(() => {
      if (state.expiresAt && Date.now() >= state.expiresAt) {
        const banEnd = Date.now() + BAN_DURATION_MS
        syncStatusToDb(state.bookingCode, 'expired')
        setState((current) => ({
          ...current,
          slot: null,
          seat: null,
          confirmed: false,
          bookingCode: '',
          expiresAt: null,
          checkedIn: false,
          checkedInAt: null,
          bannedUntil: banEnd,
          bannedStudentIds: current.student.studentId ? { ...current.bannedStudentIds, [current.student.studentId]: banEnd } : current.bannedStudentIds,
          lastExpiredNotice: true,
        }))
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [state.confirmed, state.checkedIn, state.expiresAt, state.bookingCode])
function syncStatusToDb(code: string, status: string, checkedInAt?: string) {
  if (!code) return
  supabase
    .from('canteen_logs')
    .update(checkedInAt ? { status, checked_in_at: checkedInAt } : { status })
    .eq('booking_code', code)
    .then(() => {})
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialState
    const parsed: BookingState = { ...initialState, ...JSON.parse(saved) }
    if (parsed.confirmed && !parsed.checkedIn && parsed.expiresAt && Date.now() >= parsed.expiresAt) {
      const banEnd = Date.now() + BAN_DURATION_MS
      syncStatusToDb(parsed.bookingCode, 'expired')
      return {
        ...parsed,
        slot: null,
        seat: null,
        confirmed: false,
        bookingCode: '',
        expiresAt: null,
        checkedIn: false,
        checkedInAt: null,
        bannedUntil: banEnd,
        bannedStudentIds: parsed.student.studentId ? { ...parsed.bannedStudentIds, [parsed.student.studentId]: banEnd } : parsed.bannedStudentIds,
        lastExpiredNotice: true,
      }
    }
    return parsed
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    if (!state.confirmed || state.checkedIn || !state.expiresAt) return
    const timer = setInterval(() => {
      if (state.expiresAt && Date.now() >= state.expiresAt) {
        const banEnd = Date.now() + BAN_DURATION_MS
        syncStatusToDb(state.bookingCode, 'expired')
        setState((current) => ({
          ...current,
          slot: null,
          seat: null,
          confirmed: false,
          bookingCode: '',
          expiresAt: null,
          checkedIn: false,
          checkedInAt: null,
          bannedUntil: banEnd,
          bannedStudentIds: current.student.studentId ? { ...current.bannedStudentIds, [current.student.studentId]: banEnd } : current.bannedStudentIds,
          lastExpiredNotice: true,
        }))
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [state.confirmed, state.checkedIn, state.expiresAt, state.bookingCode])
  const checkInTable = (rawScanned: string): { ok: boolean; message: string } => {
    if (!state.confirmed || !state.seat) return { ok: false, message: 'ไม่พบรายการจองที่รอการเช็กอิน' }
    if (state.checkedIn) return { ok: true, message: 'คุณได้เช็กอินเข้าโต๊ะนี้เรียบร้อยแล้ว' }
    if (state.expiresAt && Date.now() >= state.expiresAt) return { ok: false, message: 'หมดเวลาเช็กอิน 5 นาทีแล้ว' }

    let extracted = rawScanned.trim()
    try {
      if (extracted.startsWith('http')) {
        const url = new URL(extracted)
        const paramTable = url.searchParams.get('checkin') || url.searchParams.get('table')
        if (paramTable) extracted = paramTable.trim()
      }
    } catch {
      // ignore
    }

    const norm = extracted.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const exp = state.seat.table.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const isMatch = norm === exp || norm === `${state.seat.zone}${exp}` || Boolean(state.seat.seats?.some((s) => s.table.toUpperCase().replace(/[^A-Z0-9-]/g, '') === norm))

    if (!isMatch) return { ok: false, message: `โต๊ะไม่ตรงกับที่จองไว้ (คุณจองโต๊ะ ${state.seat.table} แต่สแกนได้ "${extracted}")` }

    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    syncStatusToDb(state.bookingCode, 'checked_in', nowTime)
    setState((current) => ({ ...current, checkedIn: true, checkedInAt: nowTime, expiresAt: null }))
    return { ok: true, message: `เช็กอินโต๊ะ ${state.seat.table} สำเร็จ!` }
  }

  return (
    <BookingContext.Provider
      value={{
        ...state,
        setStudent: (student) => setState((c) => ({ ...c, student, ...(c.student.grade !== student.grade ? { slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null, checkedIn: false } : {}) })),
        setSlot: (slot) => setState((c) => ({ ...c, slot, seat: null, confirmed: false, expiresAt: null, checkedIn: false })),
        setSeat: (seat) => setState((c) => ({ ...c, seat, confirmed: false, expiresAt: null, checkedIn: false })),
        confirmBooking: () =>
          setState((c) => {
            const code = c.bookingCode || `SC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
            if (c.slot && c.seat) {
              const seatDetail = c.seat.zone === 'C' ? c.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || '' : `จองทั้งโต๊ะ (${c.seat.capacity} คน)`
              supabase.from('canteen_logs').insert({
                booking_code: code,
                student_name: c.student.name,
                grade: c.student.grade,
                room: c.student.room,
                student_id: c.student.studentId,
                round_name: c.slot.round,
                time_range: c.slot.time,
                zone: c.seat.zone,
                table_code: c.seat.table,
                seat_detail: seatDetail,
                status: 'pending',
              }).then(({ error }) => {
                if (error) alert('บันทึกไม่สำเร็จ: ' + error.message)
              })
            }
            return { ...c, confirmed: true, checkedIn: false, checkedInAt: null, expiresAt: Date.now() + CHECKIN_WINDOW_MS, lastExpiredNotice: false, bookingCode: code }
          }),
        cancelBooking: () =>
          setState((c) => {
            syncStatusToDb(c.bookingCode, 'cancelled')
            return { ...c, slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null, checkedIn: false, checkedInAt: null }
          }),
        checkInTable,
        clearExpiredNotice: () => setState((c) => ({ ...c, lastExpiredNotice: false })),
      }}
    >
      {children}
    </BookingContext.Provider>
  )
}

export function useBooking() {
  const context = useContext(BookingContext)
  if (!context) throw new Error('useBooking must be used within BookingProvider')
  return context
}
  const checkInTable = (rawScanned: string): { ok: boolean; message: string } => {
    if (!state.confirmed || !state.seat) return { ok: false, message: 'ไม่พบรายการจองที่รอการเช็กอิน' }
    if (state.checkedIn) return { ok: true, message: 'คุณได้เช็กอินเข้าโต๊ะนี้เรียบร้อยแล้ว' }
    if (state.expiresAt && Date.now() >= state.expiresAt) return { ok: false, message: 'หมดเวลาเช็กอิน 5 นาทีแล้ว' }

    let extracted = rawScanned.trim()
    try {
      if (extracted.startsWith('http')) {
        const url = new URL(extracted)
        const paramTable = url.searchParams.get('checkin') || url.searchParams.get('table')
        if (paramTable) extracted = paramTable.trim()
      }
    } catch {
      // ignore
    }

    const norm = extracted.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const exp = state.seat.table.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const isMatch = norm === exp || norm === `${state.seat.zone}${exp}` || Boolean(state.seat.seats?.some((s) => s.table.toUpperCase().replace(/[^A-Z0-9-]/g, '') === norm))

    if (!isMatch) return { ok: false, message: `โต๊ะไม่ตรงกับที่จองไว้ (คุณจองโต๊ะ ${state.seat.table} แต่สแกนได้ "${extracted}")` }

    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    syncStatusToDb(state.bookingCode, 'checked_in', nowTime)
    setState((current) => ({ ...current, checkedIn: true, checkedInAt: nowTime, expiresAt: null }))
    return { ok: true, message: `เช็กอินโต๊ะ ${state.seat.table} สำเร็จ!` }
  }

  return (
    <BookingContext.Provider
      value={{
        ...state,
        setStudent: (student) => setState((c) => ({ ...c, student, ...(c.student.grade !== student.grade ? { slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null, checkedIn: false } : {}) })),
        setSlot: (slot) => setState((c) => ({ ...c, slot, seat: null, confirmed: false, expiresAt: null, checkedIn: false })),
        setSeat: (seat) => setState((c) => ({ ...c, seat, confirmed: false, expiresAt: null, checkedIn: false })),
        confirmBooking: () =>
          setState((c) => {
            const code = c.bookingCode || `SC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
            if (c.slot && c.seat) {
              const seatDetail = c.seat.zone === 'C' ? c.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || '' : `จองทั้งโต๊ะ (${c.seat.capacity} คน)`
              supabase.from('canteen_logs').insert({
                booking_code: code,
                student_name: c.student.name,
                grade: c.student.grade,
                room: c.student.room,
                student_id: c.student.studentId,
                round_name: c.slot.round,
                time_range: c.slot.time,
                zone: c.seat.zone,
                table_code: c.seat.table,
                seat_detail: seatDetail,
                status: 'pending',
              }).then(({ error }) => {
                if (error) alert('บันทึกไม่สำเร็จ: ' + error.message)
              })
            }
            return { ...c, confirmed: true, checkedIn: false, checkedInAt: null, expiresAt: Date.now() + CHECKIN_WINDOW_MS, lastExpiredNotice: false, bookingCode: code }
          }),
        cancelBooking: () =>
          setState((c) => {
            syncStatusToDb(c.bookingCode, 'cancelled')
            return { ...c, slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null, checkedIn: false, checkedInAt: null }
          }),
        checkInTable,
        clearExpiredNotice: () => setState((c) => ({ ...c, lastExpiredNotice: false })),
      }}
    >
      {children}
    </BookingContext.Provider>
  )
}

export function useBooking() {
  const context = useContext(BookingContext)
  if (!context) throw new Error('useBooking must be used within BookingProvider')
  return context
}
