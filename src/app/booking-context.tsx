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
  
