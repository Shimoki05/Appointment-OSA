import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import './GuestBooking.css'

const APPOINTMENT_REASONS = [
  'Academic Advising',
  'Scholarship Inquiry',
  'Document Request',
  'Counseling',
  'Other'
]

const TIME_SLOTS = [
  '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM'
]

export default function GuestBooking() {
  const navigate = useNavigate()
  const location = useLocation()
  const guestInfo = location.state || {}

  // Require guest info first; redirect if accessed directly
  if (!location.state) {
    navigate('/guest/login', { replace: true })
    return null
  }
  const [date, setDate] = useState(new Date())
  const [time, setTime] = useState('')
  const [reason, setReason] = useState('')

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const blanks = Array(firstDay).fill(null)

  const prevMonth = () => setDate(new Date(date.getFullYear(), date.getMonth() - 1))
  const nextMonth = () => setDate(new Date(date.getFullYear(), date.getMonth() + 1))

  const handleSubmit = (e) => {
    e.preventDefault()
    // In a real app, submit guest appointment with guestInfo + { date, time, reason }
    navigate('/', { state: { guestBooked: true } })
  }

  return (
    <div className="guest-booking-page">
      <AuthLayout side="left" subtitle="Schedule your appointments with ease.">
        <div className="guest-booking-form">
          <h2 className="guest-booking-title">Book Appointment</h2>
          <p className="guest-booking-subtitle">Select your preferred date, time, and reason for visit</p>
          <form onSubmit={handleSubmit}>
            <div className="booking-section">
              <h3>Select Date</h3>
              <div className="booking-calendar">
                <div className="calendar-header">
                  <button type="button" onClick={prevMonth}>‹</button>
                  <span>{monthNames[date.getMonth()]} {date.getFullYear()}</span>
                  <button type="button" onClick={nextMonth}>›</button>
                </div>
                <div className="calendar-weekdays">
                  {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => (
                    <span key={d} className="weekday">{d}</span>
                  ))}
                </div>
                <div className="calendar-days">
                  {blanks.map((_, i) => <div key={`b${i}`} className="day blank" />)}
                  {days.map(d => (
                    <button
                      key={d}
                      type="button"
                      className={`day ${date.getDate() === d ? 'selected' : ''}`}
                      onClick={() => setDate(new Date(date.getFullYear(), date.getMonth(), d))}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="booking-section">
              <h3>Preferred Time</h3>
              <select
                className="booking-select"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              >
                <option value="">Select time slot</option>
                {TIME_SLOTS.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="booking-section">
              <h3>Appointment Reasons</h3>
              <select
                className="booking-select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              >
                <option value="">Select reason</option>
                {APPOINTMENT_REASONS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="booking-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/guest/login')}>
                Back
              </button>
              <button type="submit" className="btn btn-blue">
                Book Appointment
              </button>
            </div>
          </form>
        </div>
      </AuthLayout>
    </div>
  )
}
