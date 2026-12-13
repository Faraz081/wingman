import './SmsConsentCheckbox.css'

export default function SmsConsentCheckbox({
  id = 'wm-sms-consent-checkbox',
  checked,
  onChange,
  required = false,
  className = '',
}) {
  return (
    <label htmlFor={id} className={`wm-sms-consent ${className}`.trim()}>
      <input
        type="checkbox"
        id={id}
        name="smsConsent"
        checked={checked}
        onChange={onChange}
        required={required}
        className="wm-sms-consent__input"
      />
      <span className="wm-sms-consent__label">
        I agree to receive text messages from Wingman about my service request. Msg &amp; data rates may apply. Reply STOP to opt out.
      </span>
    </label>
  )
}

