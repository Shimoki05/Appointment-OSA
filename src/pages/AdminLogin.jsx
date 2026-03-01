import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Input from '../components/Input'
import Button from '../components/Button'
import './AuthPages.css'
import './AdminLogin.css'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    navigate('/admin/dashboard')
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-container">
        <div className="admin-logos">
          <div className="admin-logo" />
          <div className="admin-logo-alt" />
        </div>
        <h1 className="admin-school-name">Norzagaray College</h1>
        <p className="admin-osa">Office of Student Affairs</p>
        <h2 className="admin-welcome">Welcome Back</h2>
        <p className="admin-osa">Sign in to your account</p>
        <div className="admin-divider" aria-hidden="true" />
        <form onSubmit={handleSubmit} className="admin-form">
          <Input
            label="Username"
            placeholder="Username*"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            placeholder="Password *"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Link to="/admin/forgot" className="admin-forgot">Forgot Password?</Link>
          <Button type="submit" className="w-full">Sign in</Button>
        </form>
      </div>
    </div>
  )
}
