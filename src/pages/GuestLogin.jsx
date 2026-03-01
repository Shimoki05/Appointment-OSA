import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Input from '../components/Input'
import Button from '../components/Button'
import './AuthPages.css'
import './GuestLogin.css'

export default function GuestLogin() {
  const navigate = useNavigate()
  const [view, setView] = useState('signin') // 'signin' or 'signup'
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    contact: '',
    username: '',
    password: ''
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    // on signup: proceed to booking flow with guest info
    if (view === 'signup') {
      try { localStorage.setItem('guestName', form.fullName || form.username || 'Guest') } catch (e) {}
      navigate('/guest/booking', { state: form })
      return
    }
    // on signin: store guest info and go to guest dashboard
    try { localStorage.setItem('guestName', form.fullName || form.username || 'Guest') } catch (e) {}
    navigate('/guest/dashboard', { state: { name: form.fullName || form.username } })
  }

  return (
    <div className="guest-login-page">
    <AuthLayout side="left" subtitle="Schedule your appointments with ease.">
      <div className="auth-form guest-form">
        <div className="auth-tabs">
          <button type="button" className={view==='signin'? 'active' : ''} onClick={() => setView('signin')}>Sign In</button>
          <button type="button" className={view==='signup'? 'active' : ''} onClick={() => setView('signup')}>Sign Up</button>
        </div>
        {view === 'signin' ? (
          <>
            <h2 className="auth-title">Sign in</h2>
            <p className="auth-subtitle-text">Sign in with your guest account to view bookings.</p>
            <form onSubmit={handleSubmit}>
              <Input label="Email or Username" name="username" placeholder="Email or username" value={form.username} onChange={handleChange} />
              <Input label="Password" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} />
              <div className="guest-buttons">
                <Button type="button" variant="secondary" onClick={() => navigate('/student/login')}>Back</Button>
                <Button type="submit" variant="primary">Sign In</Button>
              </div>
            </form>
          </>
        ) : (
          <>
            <h2 className="auth-title">Sign up</h2>
            <p className="auth-subtitle-text">Please enter your details to create an account.</p>
            <form onSubmit={handleSubmit}>
              <Input label="Full Name" name="fullName" placeholder="Enter your full name *" value={form.fullName} onChange={handleChange} />
              <Input label="Email Address" name="email" type="email" placeholder="Enter your email address *" value={form.email} onChange={handleChange} />
              <Input label="Contact Number" name="contact" placeholder="Enter your contact number *" value={form.contact} onChange={handleChange} />
              <Input label="Password" name="password" type="password" placeholder="Create a password" value={form.password} onChange={handleChange} />
              <div className="guest-buttons">
                <Button type="button" variant="secondary" onClick={() => setView('signin')}>Have an account?</Button>
                <Button type="submit" variant="primary">Sign up</Button>
              </div>
            </form>
          </>
        )}
      </div>
    </AuthLayout>
    </div>
  )
}
