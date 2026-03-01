import { useState, useEffect } from 'react'
import NavBar from '../components/NavBar'
import { Bar, Pie } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)
import Sidebar from '../components/Sidebar'
import WalkInModal from '../components/WalkInModal'
import NewUserModal from '../components/NewUserModal'
import './AdminDashboard.css'

const INITIAL_APPOINTMENTS = [
  { id: 2, name: 'Maria Santos', course: 'BSIT 2022-0015', time: '10:30 AM', status: 'confirmed', reason: 'Councelling', date: 'February 16, 2026', iso: '2026-02-27', start: '10:00 AM', end: '11:00 AM', email: 'maria.santos@student.edu' },
  { id: 1, name: 'Juan Dela Cruz', course: 'BSCS 2023-0001', time: '9:00 AM', status: 'pending', reason: 'Councelling', date: 'February 16, 2026', iso: '2026-02-16', start: '09:00 AM', end: '10:00 AM', email: 'juan.delacruz@student.edu' },
]

export default function AdminDashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [activeItem, setActiveItem] = useState('calendar')
  const [appointments, setAppointments] = useState(() => {
    try {
      const raw = localStorage.getItem('appointments')
      return raw ? JSON.parse(raw) : INITIAL_APPOINTMENTS
    } catch (e) { return INITIAL_APPOINTMENTS }
  })
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [isApproving, setIsApproving] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [rescheduleData, setRescheduleData] = useState({ date: '', start: '', end: '', reason: '' })
  const [showAllModal, setShowAllModal] = useState(false)
  const [showWalkInModal, setShowWalkInModal] = useState(false)
  const [availability, setAvailability] = useState(() => {
    try {
      const raw = localStorage.getItem('availability')
      return raw ? JSON.parse(raw) : { Monday: [], Tuesday: [{ start: '09:00 AM', end: '10:00 AM' }, { start: '11:00 AM', end: '12:00 PM' }], Wednesday: [{ start: '03:00 PM', end: '05:00 PM' }], Thursday: [], Friday: [] }
    } catch (e) { return { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] } }
  })
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleDay, setScheduleDay] = useState('')
  const [newStart, setNewStart] = useState('')
  const [newEnd, setNewEnd] = useState('')
  const [analyticsTab, setAnalyticsTab] = useState('history')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterDept, setFilterDept] = useState('All')
  const [filterStatus, setFilterStatus] = useState('All')
  const [fromDateFilter, setFromDateFilter] = useState('')
  const [toDateFilter, setToDateFilter] = useState('')
  const [chartRange, setChartRange] = useState('weekly')
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

  const prevMonth = () => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1))
  const nextMonth = () => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1))

  const daysInMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate()
  const firstDay = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).getDay()
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const blanks = Array(firstDay).fill(null)
  const year = selectedDate.getFullYear()
  const month = selectedDate.getMonth()
  const selectedIso = selectedDate.toISOString().slice(0,10)

  useEffect(() => {
    try { localStorage.setItem('appointments', JSON.stringify(appointments)) } catch (e) {}
  }, [appointments])

  useEffect(() => {
    try { localStorage.setItem('availability', JSON.stringify(availability)) } catch (e) {}
  }, [availability])

  // helper: parse appointment date+time into a Date
  const parseAppointmentStart = (a) => {
    try {
      const datePart = a.iso || (a.date ? (new Date(a.date)).toISOString().slice(0,10) : '')
      const timePart = a.start || a.time || ''
      if (!datePart || !timePart) return null
      const m = timePart.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
      if (!m) return new Date(`${datePart}T00:00:00`)
      let hh = parseInt(m[1],10)
      const mm = parseInt(m[2],10)
      const ampm = m[3]
      if (ampm) {
        if (ampm.toUpperCase() === 'PM' && hh !== 12) hh += 12
        if (ampm.toUpperCase() === 'AM' && hh === 12) hh = 0
      }
      const dt = new Date(datePart)
      dt.setHours(hh, mm, 0, 0)
      return dt
    } catch (e) { return null }
  }

  // push notification record and queue a placeholder email in `outbox`
  const sendNotification = (email, title, message) => {
    try {
      if (!email) return
      const raw = localStorage.getItem('notifications')
      const arr = raw ? JSON.parse(raw) : []
      arr.push({ id: Date.now(), email, title, message, createdAt: Date.now(), read: false })
      localStorage.setItem('notifications', JSON.stringify(arr))
      // simple outbox placeholder for later integration with backend
      const outRaw = localStorage.getItem('outbox')
      const out = outRaw ? JSON.parse(outRaw) : []
      out.push({ id: Date.now(), to: email, subject: title, body: message, queuedAt: Date.now() })
      localStorage.setItem('outbox', JSON.stringify(out))
      console.log('Queued notification/email to', email, title)
    } catch (e) { }
  }

  const applyBan = (email, hours = 24) => {
    try {
      if (!email) return
      const raw = localStorage.getItem('bans')
      const bans = raw ? JSON.parse(raw) : {}
      bans[email] = Date.now() + hours * 3600 * 1000
      localStorage.setItem('bans', JSON.stringify(bans))
      // also notify the user via notifications array
      const rawNot = localStorage.getItem('notifications')
      const arr = rawNot ? JSON.parse(rawNot) : []
      arr.push({ id: Date.now(), email, title: 'Booking suspended', message: `Your booking privileges have been suspended for ${hours} hours due to a missed appointment.`, createdAt: Date.now(), read: false })
      localStorage.setItem('notifications', JSON.stringify(arr))
    } catch (e) { }
  }

  const handleCreateUser = (user) => {
    try {
      const raw = localStorage.getItem('users')
      const arr = raw ? JSON.parse(raw) : []
      arr.push(user)
      localStorage.setItem('users', JSON.stringify(arr))
      console.log('Created user', user)
    } catch (e) { console.error(e) }
    setShowCreateUser(false)
  }

  // listen for global event dispatched by NavBar when admin clicks "Create User"
  useEffect(() => {
    const onOpen = () => setShowCreateUser(true)
    window.addEventListener('admin:create-user', onOpen)
    return () => window.removeEventListener('admin:create-user', onOpen)
  }, [])

  const handleWalkInSubmit = (payload) => {
    try {
      const raw = localStorage.getItem('appointments')
      const arr = raw ? JSON.parse(raw) : []
      const now = new Date()
      // handle optional date/time from payload (payload.date is YYYY-MM-DD, payload.time is HH:MM)
      let dateStr = now.toLocaleDateString()
      let iso = now.toISOString().slice(0,10)
      let timeStr = now.toLocaleTimeString()
      if (payload.date) {
        const d = new Date(payload.date)
        if (!isNaN(d)) {
          dateStr = d.toLocaleDateString()
          iso = payload.date
        }
      }
      if (payload.time) {
        const [hh, mm] = (payload.time || '').split(':')
        if (hh != null && mm != null) {
          const hhNum = parseInt(hh, 10)
          const mmNum = parseInt(mm, 10)
          const ampm = hhNum >= 12 ? 'PM' : 'AM'
          const hour12 = ((hhNum + 11) % 12) + 1
          timeStr = `${hour12}:${String(mmNum).padStart(2,'0')} ${ampm}`
        }
      }
      const obj = {
        id: Date.now(),
        name: payload.fullName || 'Guest',
        studentId: payload.role === 'Student' ? (payload.studentNumber || '') : '',
        guest: payload.role !== 'Student',
        contact: payload.email || '',
        reason: payload.reason || 'Walk-in',
        date: dateStr,
        iso,
        time: timeStr,
        status: 'confirmed',
        createdBy: 'admin'
      }
      arr.unshift(obj)
      localStorage.setItem('appointments', JSON.stringify(arr))
      setAppointments(arr)
    } catch (e) { console.error(e) }
  }

  // Scheduler: check appointments every 30s to auto-start and detect no-shows
  useEffect(() => {
    const tick = () => {
      try {
        const raw = localStorage.getItem('appointments')
        const arr = raw ? JSON.parse(raw) : []
        let changed = false
        const now = Date.now()
        const graceMs = 20 * 60 * 1000 // 20 minutes grace period
        const updated = arr.map(a => {
          const startDate = parseAppointmentStart(a)
          if (!startDate) return a
          const startTs = startDate.getTime()
          // approved -> confirmed at start time
          if (a.status === 'approved' && now >= startTs && now < startTs + graceMs) {
            changed = true
            return { ...a, status: 'confirmed', startedAt: now }
          }
          // if confirmed and past grace period without being marked done => no-show -> cancel + ban
          if (a.status === 'confirmed' && now > startTs + graceMs && a.status !== 'done') {
            changed = true
            const updatedA = { ...a, status: 'cancelled', cancelledAt: now, adminNote: 'No-show', noShow: true }
            // apply 24h ban for the user who missed
            try { applyBan(updatedA.email || updatedA.studentEmail, 24) } catch (e) {}
            sendNotification(updatedA.email || updatedA.studentEmail, `Missed appointment on ${a.date} at ${a.start || a.time}`, `You missed your appointment scheduled on ${a.date} at ${a.start || a.time}. The appointment was automatically cancelled and booking suspended for 24 hours.`)
            return updatedA
          }
          // if still approved and way past grace window (in case start moment was missed), cancel it + ban
          if (a.status === 'approved' && now > startTs + graceMs) {
            changed = true
            const updatedA = { ...a, status: 'cancelled', cancelledAt: now, adminNote: 'No-show', noShow: true }
            try { applyBan(updatedA.email || updatedA.studentEmail, 24) } catch (e) {}
            sendNotification(updatedA.email || updatedA.studentEmail, `Missed appointment on ${a.date} at ${a.start || a.time}`, `You missed your appointment scheduled on ${a.date} at ${a.start || a.time}. The appointment was automatically cancelled and booking suspended for 24 hours.`)
            return updatedA
          }
          // if rescheduled appointment reaches its start time, mark as confirmed (auto start)
          if (a.status === 'rescheduled' && now >= startTs && now < startTs + graceMs) {
            changed = true
            return { ...a, status: 'confirmed', startedAt: now }
          }
          return a
        })
        if (changed) {
          localStorage.setItem('appointments', JSON.stringify(updated))
          setAppointments(updated)
        }
      } catch (e) { }
    }
    tick()
    const id = setInterval(tick, 30 * 1000)
    return () => clearInterval(id)
  }, [])

  // compute overview counts
  const now = new Date()
  const dayIndex = now.getDay() // 0 Sun .. 6 Sat
  const mondayOffset = (dayIndex + 6) % 7 // convert to Monday=0
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset)
  weekStart.setHours(0,0,0,0)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  weekEnd.setHours(23,59,59,999)

  const weeklyCount = appointments.filter(a => {
    const ts = Number(a.id) || a.submittedAt || 0;
    const apt = new Date(ts);
    const now = new Date();
    const day = now.getDay();
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
    weekStart.setHours(0,0,0,0);
    return apt >= weekStart;
  }).length;

  const pendingCount = appointments.filter(a => a.status === 'pending').length
  const doneCount = appointments.filter(a => a.status === 'confirmed' || a.status === 'done').length
  const cancelledCount = appointments.filter(a => a.status === 'cancelled' || a.status === 'declined').length

  // Helpers to format time values
  const formatFromInput = (hhmm) => {
    if (!hhmm) return ''
    const [hh, mm] = hhmm.split(':').map(Number)
    const ampm = hh >= 12 ? 'PM' : 'AM'
    const hour = ((hh + 11) % 12) + 1
    return `${hour}:${String(mm).padStart(2,'0')} ${ampm}`
  }

  const toInputValue = (display) => {
    if (!display) return ''
    // if already in HH:MM (24) format
    if (/^\d{2}:\d{2}$/.test(display)) return display
    // try parse like '09:00 AM'
    const m = display.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
    if (!m) return ''
    let hh = parseInt(m[1],10)
    const mm = m[2]
    const ampm = m[3].toUpperCase()
    if (ampm === 'PM' && hh !== 12) hh += 12
    if (ampm === 'AM' && hh === 12) hh = 0
    return `${String(hh).padStart(2,'0')}:${mm}`
  }

  const addRange = () => {
    if (!newStart || !newEnd) return
    const start = formatFromInput(newStart)
    const end = formatFromInput(newEnd)
    setAvailability(prev => {
      const copy = { ...prev }
      copy[scheduleDay] = copy[scheduleDay] ? [...copy[scheduleDay], { start, end }] : [{ start, end }]
      return copy
    })
    setNewStart('')
    setNewEnd('')
  }

  const removeRange = (day, idx) => {
    setAvailability(prev => {
      const copy = { ...prev }
      copy[day] = (copy[day] || []).filter((_, i) => i !== idx)
      return copy
    })
  }

  // --- Analytics helpers ---
  const getDepartments = () => {
    const deps = new Set()
    appointments.forEach(a => { if (a.course) deps.add(a.course); if (a.department) deps.add(a.department) })
    return ['All', ...Array.from(deps)]
  }

  const filteredAppointments = () => {
    return appointments.filter(a => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        if (!((a.name || '').toLowerCase().includes(q) || (a.reason || '').toLowerCase().includes(q) || (a.email || '').toLowerCase().includes(q))) return false
      }
      if (filterDept && filterDept !== 'All') {
        const deptVal = a.department || a.course || ''
        if (!deptVal || !deptVal.includes(filterDept)) return false
      }
      if (filterStatus && filterStatus !== 'All') {
        if ((a.status || '').toLowerCase() !== filterStatus.toLowerCase()) return false
      }
      if (fromDateFilter) {
        const iso = a.iso || (a.date ? (new Date(a.date)).toISOString().slice(0,10) : '')
        if (!iso || iso < fromDateFilter) return false
      }
      if (toDateFilter) {
        const iso = a.iso || (a.date ? (new Date(a.date)).toISOString().slice(0,10) : '')
        if (!iso || iso > toDateFilter) return false
      }
      return true
    })
  }

  const downloadCSV = (rows) => {
    const cols = ['Date','Time','Name','Department','Reason','Status']
    const lines = [cols.join(',')]
    rows.forEach(r => {
      const date = r.date || r.iso || ''
      const time = r.start || r.time || ''
      const dept = r.department || r.course || ''
      const line = [date, time, (r.name||''), dept, (r.reason||''), (r.status||'')].map(v => '"' + String(v).replace(/"/g,'""') + '"').join(',')
      lines.push(line)
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'appointments.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPDF = (rows) => {
    // Simple printable window — user can Save as PDF from print dialog
    const w = window.open('', '_blank')
    const html = `
      <html><head><title>Appointments</title></head><body>
      <h2>Appointments</h2>
      <table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:100%">
      <thead><tr><th>Date</th><th>Time</th><th>Name</th><th>Department</th><th>Reason</th><th>Status</th></tr></thead>
      <tbody>
      ${rows.map(r => `<tr><td>${r.date||r.iso||''}</td><td>${r.start||r.time||''}</td><td>${r.name||''}</td><td>${r.department||r.course||''}</td><td>${r.reason||''}</td><td>${r.status||''}</td></tr>`).join('')}
      </tbody></table>
      </body></html>`
    w.document.write(html)
    w.document.close()
    w.print()
  }

  const computeBarData = () => {
    // Monday..Friday counts for the current week (Mon-Fri)
    const now = new Date()
    const dayIndex = now.getDay() // 0 Sun..6 Sat
    const mondayOffset = (dayIndex + 6) % 7
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset)
    weekStart.setHours(0,0,0,0)
    const labels = ['Mon','Tue','Wed','Thu','Fri']
    const counts = [0,0,0,0,0]
    appointments.forEach(a => {
      const iso = a.iso || (a.date ? (new Date(a.date)).toISOString().slice(0,10) : '')
      if (!iso) return
      const d = new Date(iso)
      const diff = Math.floor((d - weekStart) / (24*3600*1000))
      if (diff >=0 && diff < 5) counts[diff]++
    })
    return { labels, counts }
  }

  const computeStatusPie = () => {
    const map = {}
    appointments.forEach(a => {
      const s = (a.status || 'unknown')
      map[s] = (map[s] || 0) + 1
    })
    return map
  }

  // when analytics active, make content fullwidth
  const contentClass = `admin-content ${activeItem === 'availability' ? 'availability-fullwidth' : ''} ${activeItem === 'analytics' ? 'analytics-fullwidth' : ''}`

  const computeMonthlyData = () => {
    // counts per month for current year
    const labels = monthNames.map(m => m.slice(0,3))
    const counts = Array(12).fill(0)
    appointments.forEach(a => {
      const iso = a.iso || (a.date ? (new Date(a.date)).toISOString().slice(0,10) : '')
      if (!iso) return
      const d = new Date(iso)
      if (isNaN(d)) return
      counts[d.getMonth()]++
    })
    return { labels, counts }
  }

  const barChartData = () => {
    const src = chartRange === 'monthly' ? computeMonthlyData() : computeBarData()
    return {
      labels: src.labels,
      datasets: [{ label: 'Bookings', data: src.counts, backgroundColor: src.counts.map((_,i)=> ['#f56565','#f6ad55','#f6e05e','#68d391','#63b3ed','#a78bfa','#cbd5e1','#94a3b8','#d6bcf0','#a97c66','#f687b3','#f6c27a'][i%12]) }]
    }
  }

  const pieChartData = () => {
    const map = computeStatusPie()
    return {
      labels: Object.keys(map),
      datasets: [{ data: Object.values(map), backgroundColor: ['#2b6cb0','#48bb78','#f6ad55','#f56565','#a0aec0'] }]
    }
  }

  return (
    <div className="admin-dashboard">
      <NavBar userType="admin" />
      <main className="admin-main">
        <div className="overview-panel">
          <h2 className="overview-title">Appointment overview</h2>
          <div className="admin-stats">
          <div className="stat-card">
            <div>
              <div className="stat-label">This Week's Bookings</div>
              <div className="stat-value">{weeklyCount}</div>
            </div>
            <div className="stat-icon icon-calendar">📅</div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Pending for approval</div>
              <div className="stat-value">{pendingCount}</div>
            </div>
            <div className="stat-icon icon-pending">⏳</div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Done</div>
              <div className="stat-value">{doneCount}</div>
            </div>
            <div className="stat-icon icon-done">✅</div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Cancelled</div>
              <div className="stat-value">{cancelledCount}</div>
            </div>
            <div className="stat-icon icon-cancelled">❌</div>
          </div>
          </div>
        </div>

        <div className={contentClass}>
          {activeItem === 'calendar' && (
          <div className="admin-calendar-section">
            <div className="calendar-nav">
              <button onClick={prevMonth}>←</button>
              <span>{monthNames[selectedDate.getMonth()]} {selectedDate.getFullYear()}</span>
              <button onClick={nextMonth}>→</button>
            </div>
            <div className="weekdays">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="calendar-grid">
              {blanks.map((_, i) => <div key={`b${i}`} className="day blank" />)}
              {days.map(d => {
                const dateObj = new Date(year, month, d)
                const iso = dateObj.toISOString().slice(0,10)
                const apptsForDay = appointments.filter(a => a.iso === iso)
                const statuses = [...new Set(apptsForDay.map(a => a.status))]
                return (
                  <div
                    key={d}
                    className={`day ${selectedDate.getDate() === d ? 'selected' : ''}`}
                    onClick={() => setSelectedDate(dateObj)}
                  >
                    <div className="day-number">{d}</div>
                    {apptsForDay.length > 0 && (
                      <div className="day-indicators">
                        {statuses.map(s => <span key={s} className={`dot dot-${s}`} />)}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          )}

          {activeItem === 'analytics' && (
            <div className="analytics-panel">
              <div className="analytics-tabs" style={{display:'flex', alignItems:'center', justifyContent:'space-between', gap:12}}>
                <div style={{display:'flex', gap:8}}>
                  <button className={`tab-btn ${analyticsTab==='history' ? 'active' : ''}`} onClick={() => setAnalyticsTab('history')}>Appointment History</button>
                  <button className={`tab-btn ${analyticsTab==='charts' ? 'active' : ''}`} onClick={() => setAnalyticsTab('charts')}>Analytics</button>
                </div>
                <div style={{display:'flex', gap:8}}>
                  <input placeholder="Search" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} style={{padding:8, borderRadius:8, border:'1px solid #ddd'}} />
                  <select value={filterDept} onChange={e=>setFilterDept(e.target.value)} style={{padding:8, borderRadius:8}}>
                    {getDepartments().map(d=> <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} style={{padding:8, borderRadius:8}}>
                    <option>All</option>
                    <option>pending</option>
                    <option>approved</option>
                    <option>confirmed</option>
                    <option>done</option>
                    <option>cancelled</option>
                    <option>declined</option>
                  </select>
                  <input type="date" value={fromDateFilter} onChange={e=>setFromDateFilter(e.target.value)} style={{padding:8, borderRadius:8}} />
                  <input type="date" value={toDateFilter} onChange={e=>setToDateFilter(e.target.value)} style={{padding:8, borderRadius:8}} />
                  <button className="export-btn" onClick={()=>{ const rows = filteredAppointments(); downloadCSV(rows) }}>Export CSV</button>
                  <button className="export-btn" onClick={()=>{ const rows = filteredAppointments(); exportPDF(rows) }}>Export PDF</button>
                </div>
              </div>

              {analyticsTab === 'history' ? (
                <div className="history-table" style={{marginTop:16}}>
                  <table style={{width:'100%', borderCollapse:'collapse'}}>
                    <thead style={{color:'#888'}}>
                      <tr>
                        <th style={{textAlign:'left', padding:10}}>Date</th>
                        <th style={{textAlign:'left', padding:10}}>Time</th>
                        <th style={{textAlign:'left', padding:10}}>Name</th>
                        <th style={{textAlign:'left', padding:10}}>Department</th>
                        <th style={{textAlign:'left', padding:10}}>Reason</th>
                        <th style={{textAlign:'left', padding:10}}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAppointments().length === 0 ? (
                        <tr><td colSpan={6} style={{padding:60, textAlign:'center', color:'#2b6cb0'}}>No appointments yet</td></tr>
                      ) : filteredAppointments().map(a => (
                        <tr key={a.id} style={{borderTop:'1px solid #f1f1f1'}}>
                          <td style={{padding:10}}>{a.date || a.iso || ''}</td>
                          <td style={{padding:10}}>{a.start || a.time || ''}</td>
                          <td style={{padding:10}}>{a.name}</td>
                          <td style={{padding:10}}>{a.department || a.course || ''}</td>
                          <td style={{padding:10}}>{a.reason}</td>
                          <td style={{padding:10}}>{a.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="analytics-charts" style={{display:'flex', gap:20, marginTop:16}}>
                  <div style={{flex:1, padding:12, border:'1px solid #f1f1f1', borderRadius:8, background:'#fff'}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                      <h4 style={{marginTop:0}}>Bookings</h4>
                      <div style={{display:'flex', gap:8, alignItems:'center'}}>
                        <label style={{fontSize:13, color:'#556'}}>Range</label>
                        <select value={chartRange} onChange={e=>setChartRange(e.target.value)} style={{padding:6, borderRadius:8}}>
                          <option value="weekly">Weekly (Mon–Fri)</option>
                          <option value="monthly">Monthly</option>
                        </select>
                      </div>
                    </div>
                    <div style={{height:240}}>
                      <Bar data={barChartData()} options={{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{ y:{ beginAtZero:true, ticks:{stepSize:1} } } }} />
                    </div>
                  </div>

                  <div style={{width:420, padding:12, border:'1px solid #f1f1f1', borderRadius:8, background:'#fff'}}>
                    <h4 style={{marginTop:0}}>Status breakdown</h4>
                    <div style={{height:240, display:'flex', alignItems:'center', justifyContent:'center'}}>
                      <div style={{width:220}}>
                        <Pie data={pieChartData()} options={{ responsive:true, maintainAspectRatio:true, plugins:{legend:{position:'bottom'}} }} />
                      </div>
                    </div>
                    <div style={{marginTop:8}}>
                      {Object.entries(computeStatusPie()).map(([k,v],i)=> (
                        <div key={k} style={{display:'flex', gap:8, alignItems:'center', padding:'6px 0'}}>
                          <div style={{width:12, height:12, background:['#2b6cb0','#48bb78','#f6ad55','#f56565','#a0aec0'][i%5], borderRadius:4}} />
                          <div style={{flex:1, fontWeight:700}}>{k}</div>
                          <div style={{color:'#666'}}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeItem === 'calendar' && (
          <div className="admin-sidebar">
            <div className="sidebar-section">
              <h3>Appointments</h3>
                  <button className="sidebar-link" onClick={() => setShowAllModal(true)}>View all</button>
            </div>
            {(() => {
              const visible = appointments.filter(a => a.iso === selectedIso)
              if (visible.length === 0) return <div className="sidebar-empty">No appointments for this day</div>
              return visible.map(apt => (
                <div key={apt.id} className={`sidebar-card ${apt.status === 'confirmed' ? 'status-confirmed' : apt.status === 'pending' ? 'status-pending' : apt.status === 'rescheduled' ? 'status-rescheduled' : apt.status === 'done' ? 'status-done' : apt.status === 'cancelled' ? 'status-cancelled' : 'status-declined'}`}>
                <div className="sidebar-card-meta">
                  <span className="sidebar-card-time-meta">{(() => {
                    // Prefer a timestamp (id as epoch or submittedAt) to show when action happened
                    const maybeTs = (typeof apt.id === 'number' && apt.id > 1000000000) ? new Date(apt.id) : (apt.submittedAt ? new Date(apt.submittedAt) : null)
                    const now = new Date()
                    const timeStr = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

                    if (maybeTs) {
                      if (maybeTs.toDateString() === now.toDateString()) {
                        return `Today at ${timeStr(maybeTs)}`
                      }
                      return `${maybeTs.toLocaleDateString()} at ${timeStr(maybeTs)}`
                    }

                    
                    if (apt.start) {
                      // if appointment is today, show 'Today at ...'
                      const aptDate = apt.iso || ''
                      const todayIso = new Date().toISOString().slice(0,10)
                      if (aptDate === todayIso) return `Today at ${apt.start}`
                      return `${apt.date ? apt.date + ' at ' : ''}${apt.start}`
                    }

                    if (apt.time) {
                      const aptDate = apt.iso || ''
                      const todayIso = new Date().toISOString().slice(0,10)
                      if (aptDate === todayIso) return `Today at ${apt.time}`
                      return `${apt.date ? apt.date + ' at ' : ''}${apt.time}`
                    }

                    return apt.date || ''
                  })()}</span>
                  <span className={`sidebar-card-status ${apt.status === 'confirmed' ? 'status-confirmed' : apt.status === 'pending' ? 'status-pending' : apt.status === 'rescheduled' ? 'status-rescheduled' : apt.status === 'done' ? 'status-done' : apt.status === 'cancelled' ? 'status-cancelled' : 'status-declined'}`}>
                    {apt.status === 'confirmed' ? 'Ongoing' : apt.status === 'pending' ? 'For Approval' : apt.status === 'rescheduled' ? 'Rescheduled' : apt.status === 'done' ? 'Done' : 'Cancelled'}
                  </span>
                </div>

                <div className="sidebar-card-left">
                  <div className="sidebar-card-icon">🕗</div>
                  <div className="sidebar-card-time-left">{apt.start || ''}{apt.start && apt.end ? ' - ' + apt.end : ''}</div>
                </div>

                <div className="sidebar-card-info">
                  <div className="sidebar-card-name">{apt.name}</div>
                  {apt.course && <div className="sidebar-card-course">{apt.course}</div>}

                  {/* Identifier: student ID, role (alumni/teaching), guest, or email */}
                  {apt.studentId ? (
                    <div className="sidebar-card-identifier">Student ID: {apt.studentId}</div>
                  ) : apt.role ? (
                    <div className="sidebar-card-identifier">{apt.role}</div>
                  ) : apt.guest ? (
                    <div className="sidebar-card-identifier">Guest</div>
                  ) : apt.email ? (
                    <div className="sidebar-card-identifier">{apt.email}</div>
                  ) : null}

                  <div className="sidebar-card-time">Reason: {apt.reason}</div>
                </div>

                <span onClick={() => { setSelectedAppointment(apt); setDetailsOpen(true) }} className="sidebar-view" style={{cursor:'pointer'}}>View Details</span>
              </div>
              ))
            })()}
          </div>
          )}
          {/* Availability panel (when selected from Sidebar) */}
          {activeItem === 'availability' && (
            <div className="availability-panel">
              <h2>Availability Time</h2>
              <div className="availability-list">
                {['Monday','Tuesday','Wednesday','Thursday','Friday'].map(day => (
                  <div key={day} className="weekday-row">
                    <div className="weekday-day">
                      <div className="weekday-name">{day}</div>
                      <div className={`weekday-sub ${(availability[day] && availability[day].length) ? 'has-schedule' : 'no-schedule'}`}>
                        {(availability[day] && availability[day].length) ? availability[day].map(r => `${r.start} to ${r.end}`).join(' , ') : 'No Schedule'}
                      </div>
                    </div>
                    <div>
                      <button className="set-schedule-btn" onClick={() => { setScheduleDay(day); setScheduleOpen(true); setNewStart(''); setNewEnd('') }}>+ Set Time Schedule</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {showCreateUser && (
            <NewUserModal onClose={() => setShowCreateUser(false)} onCreate={handleCreateUser} />
          )}
        </div>
        {detailsOpen && selectedAppointment && (
          <div className="details-modal-overlay" onClick={() => setDetailsOpen(false)}>
            <div className={`details-modal open`} onClick={(e) => e.stopPropagation()}>
              <div className="details-top">
                <div className="details-main">
                  <h2 className="details-name">{selectedAppointment.name}</h2>
                  {selectedAppointment.course && <div className="details-course">{selectedAppointment.course}</div>}
                  {selectedAppointment.studentId ? (
                    <div className="details-id">{selectedAppointment.studentId}</div>
                  ) : selectedAppointment.guest ? (
                    <div className="details-id">Guest</div>
                  ) : selectedAppointment.email ? (
                    <div className="details-id">{selectedAppointment.email}</div>
                  ) : null}
                </div>

                <div className={`details-status ${selectedAppointment.status === 'confirmed' ? 'status-confirmed' : selectedAppointment.status === 'pending' ? 'status-pending' : selectedAppointment.status === 'rescheduled' ? 'status-rescheduled' : selectedAppointment.status === 'done' ? 'status-done' : selectedAppointment.status === 'cancelled' ? 'status-cancelled' : 'status-declined'}`}>
                    {selectedAppointment.status === 'confirmed' ? 'Ongoing' : selectedAppointment.status === 'pending' ? 'For Approval' : selectedAppointment.status === 'rescheduled' ? 'Rescheduled' : selectedAppointment.status === 'done' ? 'Done' : selectedAppointment.status === 'declined' ? 'Declined' : 'Cancelled'}
                  </div>
              </div>

              <div className="details-section">
                <h3>Reason:</h3>
                <p>{selectedAppointment.reason}</p>
              </div>

              <div className="details-section">
                <h3>Date:</h3>
                <p>{selectedAppointment.date} at {selectedAppointment.start} to {selectedAppointment.end}</p>
              </div>

              {selectedAppointment.status === 'rescheduled' && (
                <div className="details-section">
                  <h3>Rescheduled:</h3>
                  <p>Rescheduled on {selectedAppointment.date} at {selectedAppointment.start}. (Set {selectedAppointment.rescheduledAt ? new Date(selectedAppointment.rescheduledAt).toLocaleString() : ''})</p>
                </div>
              )}

              <div className="details-actions">
                {selectedAppointment.status === 'pending' ? (
                  <>
                    <button className="decline-btn" onClick={() => {
                      setAppointments(prev => prev.map(a => a.id === selectedAppointment.id ? { ...a, status: 'declined', adminNote: 'Declined by admin' } : a))
                      setSelectedAppointment(prev => ({ ...prev, status: 'declined', adminNote: 'Declined by admin' }))
                    }}>Decline</button>
                    <button className="approve-btn" onClick={() => {
                      setIsApproving(true)
                      // mark as approved first; it will automatically switch to 'confirmed' at the scheduled time
                      const approvedAt = Date.now()
                      setAppointments(prev => prev.map(a => a.id === selectedAppointment.id ? { ...a, status: 'approved', approvedAt } : a))
                      setSelectedAppointment(prev => ({ ...prev, status: 'approved', approvedAt }))
                      setTimeout(() => {
                        setIsApproving(false)
                        setDetailsOpen(false)
                        setSelectedAppointment(null)
                      }, 900)
                    }}>Approve</button>
                  </>
                ) : selectedAppointment.status === 'rescheduled' ? (
                  <>
                    <button className="close-btn" onClick={() => { setDetailsOpen(false); setSelectedAppointment(null) }}>Back</button>
                  </>
                ) : ['declined','cancelled'].includes(selectedAppointment.status) ? (
                  // For admin-initiated declined/cancelled show Reschedule; if student cancelled themselves, show no actions
                  (selectedAppointment.adminNote === 'Cancelled by student') ? (
                    null
                  ) : (
                    <>
                      <button className="reschedule-open-btn" onClick={() => {
                        setRescheduleData({ date: '', start: '', end: '', reason: '' })
                        setRescheduleOpen(true)
                      }}>Reschedule</button>
                      <button className="close-btn" onClick={() => { setDetailsOpen(false); setSelectedAppointment(null) }}>Close</button>
                    </>
                  )
                ) : (
                  selectedAppointment.status === 'confirmed' ? (
                    <button className="done-btn" onClick={() => {
                      // mark as done but keep the appointment record so it stays on the calendar
                      setAppointments(prev => prev.map(a => a.id === selectedAppointment.id ? { ...a, status: 'done' } : a))
                      setSelectedAppointment(prev => ({ ...prev, status: 'done' }))
                      setTimeout(() => {
                        setDetailsOpen(false)
                        setSelectedAppointment(null)
                      }, 300)
                    }}>Done</button>
                  ) : selectedAppointment.status === 'done' ? (
                    <button className="close-btn" onClick={() => { setDetailsOpen(false); setSelectedAppointment(null) }}>Back</button>
                  ) : (
                    <button className="close-btn" onClick={() => { setDetailsOpen(false); setSelectedAppointment(null) }}>Close</button>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {showAllModal && (
          <div className="details-modal-overlay" onClick={() => setShowAllModal(false)}>
            <div className="details-modal open" onClick={(e) => e.stopPropagation()} style={{maxWidth:800}}>
              <h2>All appointments for {selectedDate.toDateString()}</h2>
              <div style={{marginTop:12}}>
                {appointments.filter(a => a.iso === selectedIso).map(a => (
                  <div key={a.id} style={{padding:12, borderBottom:'1px solid #eee', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <div>
                      <div style={{fontWeight:800}}>{a.name}</div>
                      <div style={{color:'#556'}}>{a.start || a.time} {a.end ? ' - ' + a.end : ''} • {a.reason}</div>
                    </div>
                    <div style={{display:'flex', gap:8, alignItems:'center'}}>
                      <div style={{fontWeight:700, color: a.status === 'pending' ? '#0B63B7' : a.status === 'done' || a.status === 'confirmed' ? '#0E8A32' : '#A33131'}}>
                        {a.status === 'pending' ? 'For Approval' : a.status === 'confirmed' ? 'Ongoing' : a.status === 'done' ? 'Done' : 'Cancelled'}
                      </div>
                      <button className="view-details-btn" onClick={() => { setSelectedAppointment(a); setDetailsOpen(true); setShowAllModal(false) }}>View</button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{display:'flex', justifyContent:'flex-end', marginTop:14}}>
                <button className="close-btn" onClick={() => setShowAllModal(false)}>Close</button>
              </div>
            </div>
          </div>
        )}

        {rescheduleOpen && selectedAppointment && (
          <div className="details-modal-overlay" onClick={() => setRescheduleOpen(false)}>
            <div className="reschedule-modal" onClick={(e) => e.stopPropagation()}>
              <h2>Reschedule</h2>
              <p>Fill out the form below to reschedule your appointment with the Student Affairs Office</p>
              <div style={{display:'flex', gap:20, marginTop:18}}>
                <div style={{flex:'1 1 0'}}>
                  <label style={{display:'block', marginBottom:8}}>Choose date</label>
                  <input type="date" value={rescheduleData.date} onChange={e => setRescheduleData(d => ({ ...d, date: e.target.value }))} style={{width:'100%', padding:12, borderRadius:8, border:'1px solid #ccc'}} />
                </div>
                <div style={{flex:'1 1 0'}}>
                  <label style={{display:'block', marginBottom:8}}>Choose start time</label>
                  <input type="time" value={rescheduleData.start} onChange={e => setRescheduleData(d => ({ ...d, start: e.target.value }))} style={{width:'100%', padding:12, borderRadius:8, border:'1px solid #ccc'}} />
                  <label style={{display:'block', marginTop:12, marginBottom:8}}>Choose end time</label>
                  <input type="time" value={rescheduleData.end} onChange={e => setRescheduleData(d => ({ ...d, end: e.target.value }))} style={{width:'100%', padding:12, borderRadius:8, border:'1px solid #ccc'}} />
                </div>
              </div>

              <div style={{marginTop:14}}>
                <label style={{display:'block', marginBottom:8}}>Email</label>
                <input type="email" value={selectedAppointment.email} readOnly style={{width:'100%', padding:12, borderRadius:8, border:'1px solid #ddd', background:'#f7f7f7'}} />
              </div>

              <div style={{display:'flex', justifyContent:'flex-end', gap:12, marginTop:18}}>
                <button className="close-btn" onClick={() => setRescheduleOpen(false)}>Back</button>
                <button className="approve-btn" onClick={() => {
                  // apply reschedule: update appointment date/time and set to rescheduled
                  const resAt = Date.now()
                  setAppointments(prev => prev.map(a => a.id === selectedAppointment.id ? { ...a, date: rescheduleData.date || a.date, iso: (rescheduleData.date || a.date) ? (rescheduleData.date || a.date) : a.iso, start: rescheduleData.start || a.start, end: rescheduleData.end || a.end, reason: rescheduleData.reason || a.reason, status: 'rescheduled', rescheduledAt: resAt } : a))
                  // notify student
                  try {
                    const rawNot = localStorage.getItem('notifications')
                    const arr = rawNot ? JSON.parse(rawNot) : []
                    arr.push({ id: Date.now(), appointmentId: selectedAppointment.id, title: 'Appointment rescheduled', message: `Your appointment was rescheduled to ${rescheduleData.date} at ${rescheduleData.start}`, createdAt: Date.now(), read: false, email: selectedAppointment.email || selectedAppointment.studentEmail })
                    localStorage.setItem('notifications', JSON.stringify(arr))
                  } catch (e) {}
                  setRescheduleOpen(false)
                  setDetailsOpen(false)
                  setSelectedAppointment(null)
                }}>Send</button>
              </div>
            </div>
          </div>
        )}
        {scheduleOpen && (
          <div className="details-modal-overlay" onClick={() => setScheduleOpen(false)}>
            <div className="details-modal open" onClick={e => e.stopPropagation()} style={{maxWidth:560}}>
              <h2>Set schedule — {scheduleDay}</h2>
              <div style={{marginTop:12}}>
                <div style={{marginBottom:10, color:'#556', fontWeight:700}}>Existing time ranges</div>
                {(availability[scheduleDay] || []).length === 0 && <div style={{color:'#888'}}>No schedule</div>}
                {(availability[scheduleDay] || []).map((r, idx) => (
                  <div key={idx} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 0', borderBottom:'1px solid #f1f1f1'}}>
                    <div style={{fontWeight:700}}>{r.start} to {r.end}</div>
                    <button className="close-btn" onClick={() => removeRange(scheduleDay, idx)}>Remove</button>
                  </div>
                ))}
              </div>

              <div style={{display:'flex', gap:12, marginTop:14}}>
                <div style={{flex:1}}>
                  <label style={{display:'block', marginBottom:6}}>Start time</label>
                  <input type="time" value={newStart} onChange={e => setNewStart(e.target.value)} style={{width:'100%', padding:12, borderRadius:8, border:'1px solid #e6e6e6'}} />
                </div>
                <div style={{flex:1}}>
                  <label style={{display:'block', marginBottom:6}}>End time</label>
                  <input type="time" value={newEnd} onChange={e => setNewEnd(e.target.value)} style={{width:'100%', padding:12, borderRadius:8, border:'1px solid #e6e6e6'}} />
                </div>
              </div>
              <div style={{display:'flex', gap:12, justifyContent:'flex-start', marginTop:12}}>
                <button className="approve-btn" onClick={addRange}>Add</button>
                <button className="close-btn" onClick={() => setScheduleOpen(false)}>Done</button>
              </div>
            </div>
          </div>
        )}
        <Sidebar activeItem={activeItem} onSelect={(id) => {
          if (id === 'register-visit') {
            setShowWalkInModal(true)
            setActiveItem(id)
            return
          }
          setActiveItem(id)
        }} />
        {showWalkInModal && (
          <WalkInModal onClose={() => setShowWalkInModal(false)} onSubmit={(p) => { handleWalkInSubmit(p); setShowWalkInModal(false) }} />
        )}
      </main>
    </div>
  )
}
