import { createBrowserRouter, Navigate } from 'react-router'
import { HomePage } from '../pages/HomePage'
import { TimeSelectionPage } from '../pages/TimeSelectionPage'
import { SeatSelectionPage } from '../pages/SeatSelectionPage'
import { ConfirmationPage } from '../pages/ConfirmationPage'
import { MyBookingPage } from '../pages/MyBookingPage'

export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/select-time', Component: TimeSelectionPage },
  { path: '/select-seat', Component: SeatSelectionPage },
  { path: '/confirmation', Component: ConfirmationPage },
  { path: '/my-booking', Component: MyBookingPage },
  { path: '*', element: <Navigate to="/" replace /> },
])
