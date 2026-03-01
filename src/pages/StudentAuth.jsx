import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Input from '../components/Input'
import Button from '../components/Button'
import './AuthPages.css'
import './StudentLogin.css'

const VIEWS = { login: 'login', signup: 'signup', forgot: 'forgot' }

export default function StudentAuth() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const view = searchParams.get('view') || VIEWS.login
  const validView = VIEWS[view] ? view : VIEWS.login

  const [loginForm, setLoginForm] = useState({ studentId: '', password: '' })
  const [signupForm, setSignupForm] = useState({ studentNumber: '', email: '', contact: '', password: '' })
  const [forgotStudentNumber, setForgotStudentNumber] = useState('')

  const setView = (newView) => {
    setSearchParams({ view: newView })
  }

  const handleLoginSubmit = (e) => {
    e.preventDefault()
    navigate('/student/dashboard')
  }

  const handleSignupSubmit = (e) => {
    e.preventDefault()
    navigate('/student/dashboard')
  }

  const handleForgotSubmit = (e) => {
    e.preventDefault()
    navigate('/student/otp', { state: { studentNumber: forgotStudentNumber } })
  }

  const formSide = validView === VIEWS.login ? 'right' : 'left'

  return (
    <div className="student-login-page">
      <AuthLayout formSide={formSide}>
        <div key={validView} className="auth-form-transition auth-form">
          {validView === VIEWS.login && (
            <>
              <h2 className="auth-title">Sign in</h2>
              <form onSubmit={handleLoginSubmit}>
                <Input
                  label="Student Number"
                  placeholder="2023-0000 *"
                  value={loginForm.studentId}
                  onChange={(e) => setLoginForm((p) => ({ ...p, studentId: e.target.value }))}
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="Password *"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                />
                <div className="form-actions">
                  <button type="button" className="auth-link link-button" onClick={() => setView(VIEWS.forgot)}>
                    Forgot Password?
                  </button>
                  <Button type="submit" className="w-full">Sign In</Button>
                </div>
              </form>
              <p className="auth-footer">
                No account yet? <button type="button" className="link-button" onClick={() => setView(VIEWS.signup)}>Sign up</button>
              </p>
              <Link to="/guest/login" className="continue-guest">Continue as Guest</Link>
            </>
          )}

          {validView === VIEWS.signup && (
            <>
              <h2 className="auth-title">Sign up</h2>
              <p className="auth-instruction">Please enter your detail to create an account.</p>
              <form onSubmit={handleSignupSubmit}>
                <Input
                  label="Student Number"
                  placeholder="e.g. 2023-0000 *"
                  value={signupForm.studentNumber}
                  onChange={(e) => setSignupForm((p) => ({ ...p, studentNumber: e.target.value }))}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="e.g. student@gmail.com *"
                  value={signupForm.email}
                  onChange={(e) => setSignupForm((p) => ({ ...p, email: e.target.value }))}
                />
                <Input
                  label="Contact Number"
                  placeholder="e.g. 09XX XXX XXXX *"
                  value={signupForm.contact}
                  onChange={(e) => setSignupForm((p) => ({ ...p, contact: e.target.value }))}
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="e.g. •••••••• *"
                  value={signupForm.password}
                  onChange={(e) => setSignupForm((p) => ({ ...p, password: e.target.value }))}
                />
                <Button type="submit" className="w-full">Sign up</Button>
              </form>
              <p className="auth-footer">
                Already have an account? <button type="button" className="link-button" onClick={() => setView(VIEWS.login)}>Sign in</button>
              </p>
            </>
          )}

          {validView === VIEWS.forgot && (
            <>
              <h2 className="auth-title">Forgot Password</h2>
              <p className="auth-subtitle-text">Enter your student number.</p>
              <form onSubmit={handleForgotSubmit}>
                <Input
                  label="Student Number"
                  placeholder="2023-0000 *"
                  value={forgotStudentNumber}
                  onChange={(e) => setForgotStudentNumber(e.target.value)}
                />
                <Button type="submit" className="w-full">Forgot Password</Button>
              </form>
              <p className="auth-footer">
                Already have an account? <button type="button" className="link-button" onClick={() => setView(VIEWS.login)}>Sign in</button>
              </p>
            </>
          )}
        </div>
      </AuthLayout>
    </div>
  )
}
