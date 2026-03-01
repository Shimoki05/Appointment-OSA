import { useState } from 'react'
import './AppointmentModal.css'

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

export default function AppointmentModal({ onClose, onSubmit }) {
  const [date, setDate] = useState(new Date())
  const [time, setTime] = useState('')
  const [reason, setReason] = useState('')
  const [otherReason, setOtherReason] = useState('')
  const [availability] = useState(() => {
    try {
      const raw = localStorage.getItem('availability')
      return raw ? JSON.parse(raw) : { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] }
    } catch (e) { return { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] } }
  })

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December']
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const blanks = Array(firstDay).fill(null)

  const today = new Date()
  today.setHours(0,0,0,0)

  const prevMonth = () => {
    setDate(new Date(date.getFullYear(), date.getMonth() - 1))
  }

  const nextMonth = () => {
    setDate(new Date(date.getFullYear(), date.getMonth() + 1))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const submittedReason = reason === 'Other' && otherReason.trim() ? otherReason.trim() : reason
    onSubmit({ date, time, reason: submittedReason })
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content appointment-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Book Appointment</h2>
          <p>Select your preferred date, time, and reason for visit</p>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-section">
            <h3>Select Date</h3>
            <div className="modal-calendar">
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
                {days.map(d => {
                  const dateObj = new Date(date.getFullYear(), date.getMonth(), d)
                    // disable past dates and weekends (Sat=6, Sun=0)
                    const dayIndex = dateObj.getDay()
                    const isWeekend = (dayIndex === 0 || dayIndex === 6)
                    const disabled = dateObj.setHours(0,0,0,0) < today.getTime() || isWeekend
                  return (
                    <button
                      key={d}
                      type="button"
                      className={`day ${date.getDate() === d ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
                      onClick={() => !disabled && setDate(new Date(date.getFullYear(), date.getMonth(), d))}
                      disabled={disabled}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h3>Preferred Time</h3>
            {/** compute availability for the selected weekday and filter time slots accordingly */}
            <select
              className="modal-select"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            >
              <option value="">Select time slot</option>
              {(() => {
                  const weekdayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
                  const wd = weekdayNames[date.getDay()]
                  const ranges = availability[wd] || []

                  // If admin provided ranges, present them as combined start -> end options
                  if (ranges && ranges.length > 0) {
                    return ranges.map((r, idx) => {
                      const value = `${r.start}|${r.end}`
                      const label = `${r.start} to ${r.end}`
                      return <option key={value + idx} value={value}>{label}</option>
                    })
                  }

                  // fallback: show discrete TIME_SLOTS (legacy behavior)
                  const parseToMinutes = (str) => {
                    if (!str) return null
                    const m = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
                    if (!m) return null
                    let hh = parseInt(m[1],10)
                    const mm = parseInt(m[2],10)
                    const ampm = m[3]
                    if (ampm) {
                      const a = ampm.toUpperCase()
                      if (a === 'PM' && hh !== 12) hh += 12
                      if (a === 'AM' && hh === 12) hh = 0
                    }
                    return hh * 60 + mm
                  }

                  const slotAllowed = (slot) => {
                    if (!ranges || ranges.length === 0) return false
                    const slotMin = parseToMinutes(slot)
                    if (slotMin === null) return false
                    return ranges.some(r => {
                      const startMin = parseToMinutes(r.start)
                      const endMin = parseToMinutes(r.end)
                      if (startMin === null || endMin === null) return false
                      return slotMin >= startMin && slotMin < endMin
                    })
                  }

                  const allowed = TIME_SLOTS.filter(t => slotAllowed(t))
                  if (allowed.length === 0) {
                    return [<option key="none" value="" disabled>No available slots for {wd}</option>]
                  }
                  return allowed.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))
                })()}
            </select>
          </div>

          <div className="modal-section">
            <h3>Appointment Reasons</h3>
            <select
              className="modal-select"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            >
              <option value="">Select reason</option>
              {APPOINTMENT_REASONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            {reason === 'Other' && (
              <input
                type="text"
                className="modal-input"
                placeholder="Please specify"
                value={otherReason}
                onChange={(e) => setOtherReason(e.target.value)}
                required
              />
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-blue">
              Book Appointment
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
