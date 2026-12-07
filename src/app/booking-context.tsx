import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Student = {
  name: string
  grade: string
  room: string
  studentId: string
}

export type TimeSlot = {
  round: string
  grade: string
  time: string
  group: string
}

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
const CHECKIN_WINDOW_MS = 5 * 60 * 1000 // 5 นาที
const BAN_DURATION_MS = 24 * 60 * 60 * 1000 // แบน 24 ชั่วโมง

const BookingContext = createContext<BookingContextValue | null>(null)

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(() => {
    localStorage.removeItem('smart-canteen-booking')
    localStorage.removeItem('smart-canteen-booking-clean-v2')
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialState

    const parsed: BookingState = { ...initialState, ...JSON.parse(saved) }
    // ตรวจสอบทันทีตอนเปิดเว็บว่าคิวที่จองไว้หมดเวลา 5 นาทีหรือยัง
    if (parsed.confirmed && !parsed.checkedIn && parsed.expiresAt && Date.now() >= parsed.expiresAt) {
      const banEnd = Date.now() + BAN_DURATION_MS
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
        bannedStudentIds: parsed.student.studentId
          ? { ...parsed.bannedStudentIds, [parsed.student.studentId]: banEnd }
          : parsed.bannedStudentIds,
        lastExpiredNotice: true,
      }
    }
    return parsed
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  // ตัวจับเวลาตรวจสอบการหมดเวลา 5 นาทีอัตโนมัติทุก 1 วินาที
  useEffect(() => {
    if (!state.confirmed || state.checkedIn || !state.expiresAt) return

    const timer = setInterval(() => {
      if (state.expiresAt && Date.now() >= state.expiresAt) {
        const banEnd = Date.now() + BAN_DURATION_MS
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
          bannedStudentIds: current.student.studentId
            ? { ...current.bannedStudentIds, [current.student.studentId]: banEnd }
            : current.bannedStudentIds,
          lastExpiredNotice: true,
        }))
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [state.confirmed, state.checkedIn, state.expiresAt])

  const checkInTable = (rawScanned: string): { ok: boolean; message: string } => {
    if (!state.confirmed || !state.seat) {
      return { ok: false, message: 'ไม่พบรายการจองที่รอการเช็กอิน' }
    }
    if (state.checkedIn) {
      return { ok: true, message: 'คุณได้เช็กอินเข้าโต๊ะนี้เรียบร้อยแล้ว' }
    }
    if (state.expiresAt && Date.now() >= state.expiresAt) {
      return { ok: false, message: 'หมดเวลาเช็กอิน 5 นาทีแล้ว ระบบได้ยกเลิกการจองอัตโนมัติ' }
    }

    // ดึงรหัสโต๊ะจากข้อความหรือ URL ที่สแกนได้ (รองรับทั้ง "A1" หรือ "https://...?checkin=A1")
    let extracted = rawScanned.trim()
    try {
      if (extracted.startsWith('http')) {
        const url = new URL(extracted)
        const paramTable = url.searchParams.get('checkin') || url.searchParams.get('table')
        if (paramTable) extracted = paramTable.trim()
      }
    } catch {
      // ใช้ค่าข้อความตรงๆ หากไม่ใช่ URL
    }

    const normalizedScanned = extracted.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const expectedTable = state.seat.table.toUpperCase().replace(/[^A-Z0-9-]/g, '')
    const expectedZoneTable = `${state.seat.zone}${expectedTable}`

    const isMatch =
      normalizedScanned === expectedTable ||
      normalizedScanned === expectedZoneTable ||
      (state.seat.seats &&
        state.seat.seats.some(
          (s) =>
            s.table.toUpperCase().replace(/[^A-Z0-9-]/g, '') === normalizedScanned ||
            `${state.seat?.zone}${s.table}`.toUpperCase().replace(/[^A-Z0-9-]/g, '') === normalizedScanned
        ))

    if (!isMatch) {
      return {
        ok: false,
        message: `โต๊ะไม่ตรงกับที่จองไว้ (คุณจองโต๊ะ ${state.seat.table} แต่สแกนได้ "${extracted}")`,
      }
    }

    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    setState((current) => ({
      ...current,
      checkedIn: true,
      checkedInAt: nowTime,
      expiresAt: null,
    }))

    return { ok: true, message: `เช็กอินโต๊ะ ${state.seat.table} สำเร็จ! ขอให้มีความสุขกับมื้อกลางวัน` }
  }

  return (
    <BookingContext.Provider
      value={{
        ...state,
        setStudent: (student) =>
          setState((current) => ({
            ...current,
            student,
            ...(current.student.grade !== student.grade
              ? { slot: null, seat: null, confirmed: false, bookingCode: '', expiresAt: null, checkedIn: false }
              : {}),
          })),
        setSlot: (slot) =>
          setState((current) => ({ ...current, slot, seat: null, confirmed: false, expiresAt: null, checkedIn: false })),
        setSeat: (seat) =>
          setState((current) => ({ ...current, seat, confirmed: false, expiresAt: null, checkedIn: false })),
        confirmBooking: () =>
          setState((current) => ({
            ...current,
            confirmed: true,
            checkedIn: false,
            checkedInAt: null,
            expiresAt: Date.now() + CHECKIN_WINDOW_MS,
            lastExpiredNotice: false,
            bookingCode:
              current.bookingCode ||
              `SC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          })),
        cancelBooking: () =>
          setState((current) => ({
            ...current,
            slot: null,
            seat: null,
            confirmed: false,
            bookingCode: '',
            expiresAt: null,
            checkedIn: false,
            checkedInAt: null,
          })),
        checkInTable,
        clearExpiredNotice: () => setState((current) => ({ ...current, lastExpiredNotice: false })),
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

