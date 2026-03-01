import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import AppointmentModal from '../components/AppointmentModal'
import './StudentLanding.css'
import Chatbot from '../components/Chatbot'

export default function StudentLanding() {
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)
  const [appointments, setAppointments] = useState(() => {
    try {
      const raw = localStorage.getItem('studentAppointments')
      return raw ? JSON.parse(raw) : []
    } catch (e) { return [] }
  })
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmMessage, setConfirmMessage] = useState('')
  const [notifications, setNotifications] = useState([])

  const handleBookAppointment = (data) => {
    // check ban for this student email
    try {
      const email = localStorage.getItem('studentEmail') || 'student@example.edu'
      const rawBans = localStorage.getItem('bans')
      const bans = rawBans ? JSON.parse(rawBans) : {}
      const until = bans[email]
      if (until && Number(until) > Date.now()) {
        const untilStr = new Date(Number(until)).toLocaleString()
        setShowConfirm(true)
        setConfirmMessage(`Your booking privileges are suspended until ${untilStr}.`) 
        setTimeout(() => setShowConfirm(false), 5000)
        return
      }
    } catch (e) {}
    // determine student identity from localStorage if available
    const storedName = localStorage.getItem('studentName')
    const storedId = localStorage.getItem('studentId')
    const email = localStorage.getItem('studentEmail') || 'student@example.edu'
    const makeTitle = (s) => s.split(/\.|_|-|\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    const fallbackName = makeTitle(email.split('@')[0])
    const studentName = storedName || fallbackName
    const studentId = storedId || ''

    // data.time may be either a single time like '9:00 AM' or a combined '09:00 AM|10:00 AM'
    const timeValue = data.time || ''
    let displayTime = timeValue
    let start = ''
    let end = ''
    if (timeValue.includes('|')) {
      const parts = timeValue.split('|')
      start = parts[0]
      end = parts[1]
      displayTime = `${start} to ${end}`
    } else {
      start = timeValue
      end = ''
    }

    const newAppointment = {
      id: Date.now(),
      date: data.date.toLocaleDateString(),
      iso: data.date.toISOString().slice(0,10),
      time: displayTime,
      start: start,
      end: end,
      reason: data.reason,
      status: 'pending',
      studentEmail: email,
      name: studentName,
      studentId: studentId,
      guest: false
    }
    const next = [newAppointment, ...appointments]
    setAppointments(next)
    try { localStorage.setItem('studentAppointments', JSON.stringify(next)) } catch (e) {}
    // also add to admin appointments list so admin sees the booking
    try {
      const allRaw = localStorage.getItem('appointments')
      const all = allRaw ? JSON.parse(allRaw) : []
      all.unshift({ id: newAppointment.id, name: newAppointment.name || 'Student', studentId: newAppointment.studentId || '', guest: false, course: '', iso: newAppointment.iso, start: newAppointment.start || newAppointment.time, end: newAppointment.end || '', status: 'pending', reason: newAppointment.reason, email: newAppointment.studentEmail })
      localStorage.setItem('appointments', JSON.stringify(all))
      // notify admin about new request (admin sees notifications with no email or all)
      try {
        const rawNot = localStorage.getItem('notifications')
        const arr = rawNot ? JSON.parse(rawNot) : []
        arr.push({ id: Date.now(), appointmentId: newAppointment.id, title: 'New appointment request', message: `${newAppointment.name} requested an appointment on ${newAppointment.date} at ${newAppointment.time}`, createdAt: Date.now(), read: false, studentId: newAppointment.studentId, email: newAppointment.studentEmail })
        localStorage.setItem('notifications', JSON.stringify(arr))
      } catch (e) {}
    } catch (e) {}
    setShowConfirm(true)
    setConfirmMessage('Appointment requested successfully!')
    setTimeout(() => setShowConfirm(false), 3000)
  }

  const handleCancel = (id) => {
    const updated = appointments.map(a =>
      a.id === id ? { ...a, status: 'cancelled' } : a
    )
    setAppointments(updated)
    try { localStorage.setItem('studentAppointments', JSON.stringify(updated)) } catch (e) {}

    // update admin list record
    try {
      const allRaw = localStorage.getItem('appointments')
      const all = allRaw ? JSON.parse(allRaw) : []
      const newAll = all.map(o =>
        o.id === id ? { ...o, status: 'cancelled', adminNote: 'Cancelled by student' } : o
      )
      localStorage.setItem('appointments', JSON.stringify(newAll))
      // notify admin that student cancelled
      try {
        const rawNot = localStorage.getItem('notifications')
        const arr = rawNot ? JSON.parse(rawNot) : []
        const cancelledA = (appointments.find(a => a.id === id) || {})
        arr.push({ id: Date.now(), appointmentId: id, title: 'Appointment cancelled by student', message: `${cancelledA.name || 'A student'} cancelled their appointment on ${cancelledA.date || ''} at ${cancelledA.time || ''}`, createdAt: Date.now(), read: false, studentId: cancelledA.studentId || cancelledA.studentId, email: cancelledA.studentEmail })
        localStorage.setItem('notifications', JSON.stringify(arr))
      } catch (e) {}
    } catch (e) {}

    setShowConfirm(true)
    setConfirmMessage('Appointment cancelled')
    setTimeout(() => setShowConfirm(false), 3000)
  }

  // load notifications for this student
  useEffect(() => {
    const load = () => {
      try {
        const email = localStorage.getItem('studentEmail') || 'student@example.edu'
        const raw = localStorage.getItem('notifications')
        const all = raw ? JSON.parse(raw) : []
        const mine = all.filter(n => n.email === email).sort((a,b) => b.createdAt - a.createdAt)
        setNotifications(mine)
      } catch (e) { setNotifications([]) }
    }
    load()
    const id = setInterval(load, 10 * 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="student-landing">
      <Chatbot />
      <NavBar userType="student" />
      <main className="student-main">
        {showConfirm && (
          <div className="confirm-notification">
            <span className="confirm-icon">✓</span>
            <span>{confirmMessage}</span>
          </div>
        )}
        {/* Notifications are now available in the navbar dropdown; removed inline notifications bar */}
        <section className="appointments-section">
          <div className="section-header">
            <div>
              <h1>Appointments</h1>
              <p className="section-subtitle">Manage your OSA appointments</p>
            </div>
            <button
              className="btn-appointment"
              onClick={() => setShowModal(true)}
            >
              <span className="add-icon">+</span>
              Add Appointment
            </button>
          </div>
          <div className="section-divider" />
          <div className="appointments-content">
            {appointments.filter(a => a.status === 'pending').length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <svg width="98" height="98" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </div>
                <p>No Appointments</p>
              </div>
            ) : (
              <div className="appointment-cards">
                {appointments.filter(a => a.status === 'pending').map(apt => (
                  <div key={apt.id} className={`appointment-card card-${apt.status}`}>
                    <div className="apt-header">
                      <div className="apt-title-section">
                        <div className="apt-title">{apt.reason}</div>
                        <div className="apt-datetime">{apt.date} at {apt.time} AM</div>
                      </div>
                      <div className="apt-header-actions">
                        <span className={`status-badge status-${apt.status}`}>
                          {apt.status === 'pending' ? 'Pending for approval' : apt.status}
                        </span>
                        {apt.status === 'pending' && (
                          <span
                            className="cancel-btn"
                            onClick={() => handleCancel(apt.id)}
                            title="Cancel appointment"
                          >
                            🗑
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="apt-reason-section">
                      <span className="apt-reason-label">Reason:</span>
                      <span className="apt-reason-text">For {apt.reason}</span>
                    </div>
                    <div className="apt-footer">
                      <span className="apt-submitted">Submitted on {apt.date} at {apt.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="history-section">
          <div className="section-header">
            <div>
              <h1>Appointment History</h1>
              <p className="section-subtitle">Past and completed appointments</p>
            </div>
          </div>
          <div className="section-divider" />
          <div className="history-content">
            {appointments.filter(a => a.status !== 'pending').length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon history-icon">
                  <svg width="98" height="98" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <p>No Appointments</p>
              </div>
            ) : (
              <div className="appointment-cards">
                {appointments.filter(a => a.status !== 'pending').map(apt => (
                  <div key={apt.id} className={`appointment-card card-${apt.status}`}>
                    <div className="apt-header">
                      <div className="apt-title-section">
                        <div className="apt-title">{apt.reason}</div>
                        <div className="apt-datetime">{apt.date} at {apt.time} AM</div>
                      </div>
                      <div className="apt-header-actions">
                        <span className={`status-badge status-${apt.status}`}>
                          {apt.status === 'cancelled' ? 'Cancelled' : apt.status === 'done' ? 'Done' : apt.status === 'approved' ? 'Approved' : apt.status}
                        </span>
                      </div>
                    </div>
                    <div className="apt-reason-section">
                      <span className="apt-reason-label">Specific Requirements:</span>
                      <span className="apt-reason-text">{apt.reason}</span>
                    </div>
                    <div className="apt-footer">
                      {apt.status === 'cancelled' ? (
                        <span className="apt-submitted">Cancelled at: {apt.date} at {apt.time}</span>
                      ) : (
                        <span className="apt-submitted">Submitted on {apt.date} at {apt.time}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      {showModal && (
        <AppointmentModal
          onClose={() => setShowModal(false)}
          onSubmit={handleBookAppointment}
        />
      )}
    </div>
  )
}
