import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
})

export async function sendResetEmail(to, name, link) {
  await transporter.sendMail({
    from: `"Wingman Support" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Reset your Wingman password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto;">
        <h2 style="color:#ff471a;">Reset your password</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your Wingman password. Click the button below to choose a new one.</p>
        <p style="text-align:center; margin: 30px 0;">
          <a href="${link}" style="background:#ff471a; color:#fff; padding:14px 28px; border-radius:8px; text-decoration:none; font-weight:bold;">
            Reset Password
          </a>
        </p>
        <p>This link expires in 30 minutes. If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  })
}