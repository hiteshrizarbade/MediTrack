const express = require('express');
const nodemailer = require('nodemailer');
const bodyParser = require('body-parser');

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.json());
app.use(express.static('public')); // Serve your static HTML/CSS/JS files from a 'public' folder

// Temporary storage for OTPs (in a real app, use a database like MongoDB or Redis)
const otpStore = {};

// Nodemailer transporter setup (replace with your actual email credentials)
const transporter = nodemailer.createTransport({
    service: 'gmail', // or 'smtp' for other services
    auth: {
        user: 'your_email@gmail.com', // Your email address
        pass: 'your_app_password'     // Your generated app password for Gmail
    }
});

// Endpoint to send OTP
app.post('/api/send-otp', async (req, res) => {
    const { email } = req.body;

    // In a real app, verify the email exists in your user database first
    // For this example, we'll assume it's a valid email.

    if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP with an expiration time (e.g., 5 minutes)
    otpStore[email] = {
        otp: otp,
        timestamp: Date.now() + 5 * 60 * 1000 // OTP expires in 5 minutes
    };

    const mailOptions = {
        from: 'your_email@gmail.com',
        to: email,
        subject: 'Password Reset OTP',
        text: Your OTP for password reset is: ${otp}
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(OTP sent to ${email});
        res.json({ success: true, message: 'OTP sent successfully.' });
    } catch (error) {
        console.error('Error sending email:', error);
        res.status(500).json({ success: false, message: 'Failed to send OTP.' });
    }
});

// Endpoint to verify OTP
app.post('/api/verify-otp', (req, res) => {
    const { email, otp } = req.body;
    const stored = otpStore[email];

    if (!stored) {
        return res.status(400).json({ success: false, message: 'OTP not found or expired.' });
    }

    if (Date.now() > stored.timestamp) {
        delete otpStore[email];
        return res.status(400).json({ success: false, message: 'OTP has expired.' });
    }

    if (otp === stored.otp) {
        // Successful verification. You can now allow the user to set a new password.
        // In a real application, this would trigger the next step of the password reset flow.
        delete otpStore[email]; // Consume the OTP after use
        res.json({ success: true, message: 'OTP verified successfully.' });
    } else {
        res.status(401).json({ success: false, message: 'Invalid OTP.' });
    }
});

app.listen(port, () => {
    console.log(Server running at http://localhost:${port});
});