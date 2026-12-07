import nodemailer from 'nodemailer';

const isSmtpConfigured = () => {
    return Boolean(
        process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS
    );
};

export async function sendVerificationEmail(toEmail, rawToken) {
    const baseUrl = (process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
    const verifyUrl = `${baseUrl}/verify?token=${encodeURIComponent(rawToken)}`

    if (!isSmtpConfigured()) {
        console.log('========================================');
        console.log('EMAIL VERIFICATION (CONSOLE FALLBACK)');
        console.log(`To: ${toEmail}`);
        console.log(`Verify link: ${verifyUrl}`);
        console.log('========================================');
        return { delivered: false, fallback: true };
    }

    const port = Number(process.env.SMTP_PORT) || 587;
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465, // true for 465 (SSL), false for 587 (STARTTLS)
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });

    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;

    await transporter.sendMail({
        from: fromAddress,
        to: toEmail,
        subject: 'Verify your Stevens Campus Marketplace account',
        text: `Welcome to Stevens Campus Marketplace!\n\nOpen this link to verify your account (expires in 24 hours):\n${verifyUrl}`,
        html: `
      <p>Welcome to Stevens Campus Marketplace!</p>
      <p>Click the link below to verify your Stevens email address (expires in 24 hours):</p>
      <p><a href="${verifyUrl}">Verify My Account</a></p>
    `
    });

    return { delivered: true, fallback: false };

}