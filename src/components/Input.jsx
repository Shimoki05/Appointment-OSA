import './Input.css'

export default function Input({ label, placeholder, type = 'text', ...props }) {
  return (
    <div className="form-field">
      {label && <label className="form-label">{label}</label>}
      <input
        type={type}
        className="form-input"
        placeholder={placeholder}
        {...props}
      />
    </div>
  )
}
