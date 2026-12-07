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
}

type BookingContextValue = BookingState & {
  setStudent: (student: Student) => void
  setSlot: (slot: TimeSlot) => void
  setSeat: (seat: SeatChoice) => void
  confirmBooking: () => void
  cancelBooking: () => void
}

const initialState: BookingState = {
  student: { name: '', grade: '', room: '', studentId: '' },
  slot: null,
  seat: null,
  confirmed: false,
  bookingCode: '',
}

const STORAGE_KEY = 'smart-canteen-booking-clean-v2'

const BookingContext = createContext<BookingContextValue | null>(null)

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(() => {
    localStorage.removeItem('smart-canteen-booking')
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...initialState, ...JSON.parse(saved) } : initialState
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  return (
    <BookingContext.Provider
      value={{
        ...state,
        setStudent: (student) =>
          setState((current) => ({
            ...current,
            student,
            ...(current.student.grade !== student.grade
              ? { slot: null, seat: null, confirmed: false, bookingCode: '' }
              : {}),
          })),
        setSlot: (slot) =>
          setState((current) => ({ ...current, slot, seat: null, confirmed: false })),
        setSeat: (seat) =>
          setState((current) => ({ ...current, seat, confirmed: false })),
        confirmBooking: () =>
          setState((current) => ({
            ...current,
            confirmed: true,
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
          })),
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
