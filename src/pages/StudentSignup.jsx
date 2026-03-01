import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Input from '../components/Input'
import Button from '../components/Button'
import './AuthPages.css'

export default function StudentSignup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    studentNumber: '',
    email: '',
    contact: '',
    password: ''
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    navigate('/student/dashboard')
  }

  return (
    <AuthLayout side="right" subtitle="Create your account">
      <div className="auth-form">
        <h2 className="auth-title">Sign up</h2>
        <form onSubmit={handleSubmit}>
          <Input
            label="Student Number"
            name="studentNumber"
            placeholder="e.g. 2023-0000 *"
            value={form.studentNumber}
            onChange={handleChange}
          />
          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="e.g. student@gmail.com *"
            value={form.email}
            onChange={handleChange}
          />
          <Input
            label="Contact Number"
            name="contact"
            placeholder="e.g. 09XX XXX XXXX*"
            value={form.contact}
            onChange={handleChange}
          />
          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="e.g. ••••••••"
            value={form.password}
            onChange={handleChange}
          />
          <Button type="submit" className="w-full">Sign up</Button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/student/login">Sign in</Link>
        </p>

        <div className="auth-back auth-bottom">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>
      </div>
    </AuthLayout>
  )
}
