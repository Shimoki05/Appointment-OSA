import { useState, useEffect, useRef } from 'react'
import './ProfileModal.css'

export default function ProfileModal({ userType = 'student', onClose }) {
  const prefix = userType === 'admin' ? 'admin' : 'student'
  const nameKey = `${prefix}Name`
  const emailKey = `${prefix}Email`
  const idKey = `${prefix}Id`
  const courseKey = `${prefix}Course`
  const contactKey = `${prefix}Contact`
  const avatarKey = `${prefix}Avatar`

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [ident, setIdent] = useState('')
  const [course, setCourse] = useState('')
  const [contact, setContact] = useState('')
  const [avatar, setAvatar] = useState(null)
  const [preview, setPreview] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => {
    try {
      const n = localStorage.getItem(nameKey) || ''
      const e = localStorage.getItem(emailKey) || ''
      const i = localStorage.getItem(idKey) || ''
      const crs = localStorage.getItem(courseKey) || ''
      const c = localStorage.getItem(contactKey) || ''
      const a = localStorage.getItem(avatarKey) || ''
      setName(n)
      setEmail(e)
      setIdent(i)
      setCourse(crs)
      setContact(c)
      setAvatar(a)
      setPreview(a || null)
    } catch (e) {}
  }, [])

  const onFile = (e) => {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setPreview(ev.target.result)
    }
    reader.readAsDataURL(f)
  }

  const handleSave = () => {
    try {
      if (preview) localStorage.setItem(avatarKey, preview)
    } catch (e) {}
    if (typeof onClose === 'function') onClose()
  }

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="profile-modal-inner">
          <h3 className="profile-title">Personal Information</h3>
          <div className="profile-grid">
            <div className="profile-left">
              <div className="avatar-preview">
                {preview ? (
                  <img src={preview} alt="avatar preview" />
                ) : (
                  <div className="avatar-placeholder">👤</div>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" id="profile-file" className="profile-file" onChange={onFile} />
              <label htmlFor="profile-file" className="profile-browse">Browse</label>
            </div>
            <div className="profile-right">
              <label className="field-label">Full Name</label>
              <input className="field-input" value={name} disabled />

              <label className="field-label">Student ID</label>
              <input className="field-input" value={ident} disabled />

              <label className="field-label">Course</label>
              <input className="field-input" value={course} disabled />

              <label className="field-label">Email Address</label>
              <input className="field-input" value={email} disabled />

              <label className="field-label">Contact Number</label>
              <input className="field-input" value={contact} disabled />

              <div className="profile-actions">
                <button className="btn btn-secondary" onClick={onClose}>Close</button>
                <button className="btn btn-primary" onClick={handleSave}>Update</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
