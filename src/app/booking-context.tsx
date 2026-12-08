import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  ['https://', 'rrqmfmkuozaaxwyyxwvh', '.supabase.co'].join(''),
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycW1mbWt1b3phYXh3eXl4d3ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMDI1NzMsImV4cCI6MjExMTY3ODU3M30.QnVZ2T8eL_pwSwWDTv-qUg9bgqDWSFyhAuTvcZZ9sD4'
)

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

const KEY = 'smart-canteen-booking-clean-v3'
const WIN_MS = 5 * 60 * 1000
const BAN_MS = 24 * 60 * 60 * 1000
const BookingContext = createContext<BookingContextValue | null>(null)

function updateDb(code: string, data: Record<string, string>) {
  if (code) supabase.from('canteen_logs').update(data).eq('booking_code', code).then(() => {})
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(() => {
    const saved = localStorage.getItem(KEY)
    if (!saved) return initialState
    const p: BookingState = { ...initialState, ...JSON.parse(saved) }
    if (p.confirmed && !p.checkedIn && p.expiresAt && Date.now() >= p.expiresAt) {
      const banEnd = Date.now() + BAN_MS
      updateDb(p.bookingCode, { status: 'expired' })
      return {
        ...p, slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null,
        checkedIn: false, checkedInAt: null, bannedUntil: banEnd, lastExpiredNotice: true,
        bannedStudentIds: p.student.studentId ? { ...p.bannedStudentIds, [p.student.studentId]: banEnd } : p.bannedStudentIds,
      }
    }
    return p
  })

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  useEffect(() => {
    if (!state.confirmed || state.checkedIn || !state.expiresAt) return
    const timer = setInterval(() => {
      if (state.expiresAt && Date.now() >= state.expiresAt) {
        const banEnd = Date.now() + BAN_MS
        updateDb(state.bookingCode, { status: 'expired' })
        setState((c) => ({
          ...c, slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null,
          checkedIn: false, checkedInAt: null, bannedUntil: banEnd, lastExpiredNotice: true,
          bannedStudentIds: c.student.studentId ? { ...c.bannedStudentIds, [c.student.studentId]: banEnd } : c.bannedStudentIds,
        }))
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [state.confirmed, state.checkedIn, state.expiresAt, state.bookingCode])

  const checkInTable = (raw: string) => {
    if (!state.confirmed || !state.seat) return { ok: false, message: 'ไม่พบรายการจองที่รอการเช็กอิน' }
    if (state.checkedIn) return { ok: true, message: 'คุณได้เช็กอินเข้าโต๊ะนี้เรียบร้อยแล้ว' }
    if (state.expiresAt && Date.now() >= state.expiresAt) return { ok: false, message: 'หมดเวลาเช็กอิน 5 นาทีแล้ว' }

    let code = raw.trim()
    try {
      if (code.startsWith('http')) {
        const u = new URL(code)
        code = (u.searchParams.get('checkin') || u.searchParams.get('table') || code).trim()
      }
    } catch {}

    const norm = code.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const exp = state.seat.table.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const match = norm === exp || norm === `${state.seat.zone}${exp}` || Boolean(state.seat.seats?.some((s) => s.table.toUpperCase().replace(/[^A-Z0-9-]/g, '') === norm))
    if (!match) return { ok: false, message: `โต๊ะไม่ตรงกับที่จองไว้ (จองโต๊ะ ${state.seat.table} แต่สแกนได้ "${code}")` }

    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    updateDb(state.bookingCode, { status: 'checked_in', checked_in_at: nowTime })
    setState((c) => ({ ...c, checkedIn: true, checkedInAt: nowTime, expiresAt: null }))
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
              const detail = c.seat.zone === 'C' ? c.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || '' : `จองทั้งโต๊ะ (${c.seat.capacity} คน)`
              supabase.from('canteen_logs').insert({
                booking_code: code, student_name: c.student.name, grade: c.student.grade, room: c.student.room,
                student_id: c.student.studentId, round_name: c.slot.round, time_range: c.slot.time,
                zone: c.seat.zone, table_code: c.seat.table, seat_detail: detail, status: 'pending',
              }).then(({ error }) => { if (error) alert('บันทึกไม่สำเร็จ: ' + error.message) })
            }
            return { ...c, confirmed: true, checkedIn: false, checkedInAt: null, expiresAt: Date.now() + WIN_MS, lastExpiredNotice: false, bookingCode: code }
          }),
        cancelBooking: () =>
          setState((c) => {
            updateDb(c.bookingCode, { status: 'cancelled' })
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
  const ctx = useContext(BookingContext)
  if (!ctx) throw new Error('useBooking must be used within BookingProvider')
  return ctx
}
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  ['https://', 'rrqmfmkuozaaxwyyxwvh', '.supabase.co'].join(''),
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycW1mbWt1b3phYXh3eXl4d3ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMDI1NzMsImV4cCI6MjExMTY3ODU3M30.QnVZ2T8eL_pwSwWDTv-qUg9bgqDWSFyhAuTvcZZ9sD4'
)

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

const KEY = 'smart-canteen-booking-clean-v3'
const WIN_MS = 5 * 60 * 1000
const BAN_MS = 24 * 60 * 60 * 1000
const BookingContext = createContext<BookingContextValue | null>(null)

function updateDb(code: string, data: Record<string, string>) {
  if (code) supabase.from('canteen_logs').update(data).eq('booking_code', code).then(() => {})
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(() => {
    const saved = localStorage.getItem(KEY)
    if (!saved) return initialState
    const p: BookingState = { ...initialState, ...JSON.parse(saved) }
    if (p.confirmed && !p.checkedIn && p.expiresAt && Date.now() >= p.expiresAt) {
      const banEnd = Date.now() + BAN_MS
      updateDb(p.bookingCode, { status: 'expired' })
      return {
        ...p, slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null,
        checkedIn: false, checkedInAt: null, bannedUntil: banEnd, lastExpiredNotice: true,
        bannedStudentIds: p.student.studentId ? { ...p.bannedStudentIds, [p.student.studentId]: banEnd } : p.bannedStudentIds,
      }
    }
    return p
  })

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  useEffect(() => {
    if (!state.confirmed || state.checkedIn || !state.expiresAt) return
    const timer = setInterval(() => {
      if (state.expiresAt && Date.now() >= state.expiresAt) {
        const banEnd = Date.now() + BAN_MS
        updateDb(state.bookingCode, { status: 'expired' })
        setState((c) => ({
          ...c, slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null,
          checkedIn: false, checkedInAt: null, bannedUntil: banEnd, lastExpiredNotice: true,
          bannedStudentIds: c.student.studentId ? { ...c.bannedStudentIds, [c.student.studentId]: banEnd } : c.bannedStudentIds,
        }))
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [state.confirmed, state.checkedIn, state.expiresAt, state.bookingCode])

  const checkInTable = (raw: string) => {
    if (!state.confirmed || !state.seat) return { ok: false, message: 'ไม่พบรายการจองที่รอการเช็กอิน' }
    if (state.checkedIn) return { ok: true, message: 'คุณได้เช็กอินเข้าโต๊ะนี้เรียบร้อยแล้ว' }
    if (state.expiresAt && Date.now() >= state.expiresAt) return { ok: false, message: 'หมดเวลาเช็กอิน 5 นาทีแล้ว' }

    let code = raw.trim()
    try {
      if (code.startsWith('http')) {
        const u = new URL(code)
        code = (u.searchParams.get('checkin') || u.searchParams.get('table') || code).trim()
      }
    } catch {}

    const norm = code.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const exp = state.seat.table.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const match = norm === exp || norm === `${state.seat.zone}${exp}` || Boolean(state.seat.seats?.some((s) => s.table.toUpperCase().replace(/[^A-Z0-9-]/g, '') === norm))
    if (!match) return { ok: false, message: `โต๊ะไม่ตรงกับที่จองไว้ (จองโต๊ะ ${state.seat.table} แต่สแกนได้ "${code}")` }

    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    updateDb(state.bookingCode, { status: 'checked_in', checked_in_at: nowTime })
    setState((c) => ({ ...c, checkedIn: true, checkedInAt: nowTime, expiresAt: null }))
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
              const detail = c.seat.zone === 'C' ? c.seat.seats?.map((i) => `${i.table} ${i.seat}`).join(', ') || '' : `จองทั้งโต๊ะ (${c.seat.capacity} คน)`
              supabase.from('canteen_logs').insert({
                booking_code: code, student_name: c.student.name, grade: c.student.grade, room: c.student.room,
                student_id: c.student.studentId, round_name: c.slot.round, time_range: c.slot.time,
                zone: c.seat.zone, table_code: c.seat.table, seat_detail: detail, status: 'pending',
              }).then(({ error }) => { if (error) alert('บันทึกไม่สำเร็จ: ' + error.message) })
            }
            return { ...c, confirmed: true, checkedIn: false, checkedInAt: null, expiresAt: Date.now() + WIN_MS, lastExpiredNotice: false, bookingCode: code }
          }),
        cancelBooking: () =>
          setState((c) => {
            updateDb(c.bookingCode, { status: 'cancelled' })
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
  const ctx = useContext(BookingContext)
  if (!ctx) throw new Error('useBooking must be used within BookingProvider')
  return ctx
}
