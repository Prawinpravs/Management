const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const DATA_FILE = path.join(__dirname, 'meetings.json');
const PORT = process.env.PORT || 3000;
const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || `http://localhost:${PORT}`;

const app = express();
app.use(cors());
app.use(express.json());

function loadMeetings() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    return [];
  }
}

function saveMeetings(meetings) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(meetings, null, 2));
}

function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.mailtrap.io';
  const port = Number(process.env.SMTP_PORT || 2525);
  const user = process.env.SMTP_USER || process.env.MAILTRAP_USER;
  const pass = process.env.SMTP_PASS || process.env.MAILTRAP_PASS;
  const secure = process.env.SMTP_SECURE === 'true';

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass
    }
  });
}

async function sendApprovalEmail(meeting) {
  const transporter = createTransporter();
  if (!transporter) {
    console.log('SMTP not configured. Skipping email send.');
    return;
  }

  const approveUrl = `${BACKEND_BASE_URL}/api/meetings/${meeting.id}/approve?token=${meeting.token}`;
  const rejectUrl = `${BACKEND_BASE_URL}/api/meetings/${meeting.id}/reject?token=${meeting.token}`;

  const mailOptions = {
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: meeting.contactEmail,
    subject: `Approve or Reject Meeting for ${meeting.clientName}`,
    html: `
      <p>Hello ${meeting.contactPerson || meeting.clientName},</p>
      <p>Please approve or reject the scheduled meeting:</p>
      <ul>
        <li>Client: ${meeting.clientName}</li>
        <li>Meeting Type: ${meeting.meetingType}</li>
        <li>Date: ${meeting.meetingDate}</li>
        <li>Time: ${meeting.inTime} - ${meeting.outTime}</li>
      </ul>
      <p>
        <a href="${approveUrl}">Approve Meeting</a><br>
        <a href="${rejectUrl}">Reject Meeting</a>
      </p>
    `
  };

  await transporter.sendMail(mailOptions);
}

function findMeetingById(meetings, id) {
  return meetings.find((meeting) => meeting.id === id);
}

app.get('/api/meetings', (req, res) => {
  const meetings = loadMeetings();
  res.json(meetings);
});

app.get('/api/meetings/:id', (req, res) => {
  const meetings = loadMeetings();
  const meeting = findMeetingById(meetings, req.params.id);
  if (!meeting) {
    return res.status(404).json({ error: 'Meeting not found' });
  }
  res.json(meeting);
});

app.post('/api/meetings', async (req, res) => {
  const {
    clientName,
    phoneNumber,
    laptopSerial,
    contactPerson,
    location,
    visitorPass,
    contactEmail,
    meetingType,
    priority,
    meetingDate,
    inTime,
    outTime
  } = req.body;

  const requiredFields = [
    'clientName',
    'contactPerson',
    'contactEmail',
    'meetingType',
    'priority',
    'meetingDate',
    'inTime',
    'outTime'
  ];

  const missing = requiredFields.filter((field) => !req.body[field]);
  if (missing.length > 0) {
    return res.status(400).json({ error: `Missing fields: ${missing.join(', ')}` });
  }

  const meetings = loadMeetings();
  const meeting = {
    id: uuidv4(),
    token: uuidv4(),
    clientName,
    phoneNumber,
    laptopSerial,
    contactPerson,
    location,
    visitorPass,
    contactEmail,
    meetingType,
    priority,
    meetingDate,
    inTime,
    outTime,
    status: 'Pending',
    createdAt: new Date().toISOString()
  };

  meetings.push(meeting);
  saveMeetings(meetings);

  try {
    await sendApprovalEmail(meeting);
  } catch (error) {
    console.error('Email send failed:', error);
  }

  res.status(201).json(meeting);
});

app.put("/api/meetings/:id/outtime", (req,res)=>{

    const meetings = loadMeetings();

    const meeting =
        meetings.find(m=>m.id===req.params.id);

    if(!meeting){

        return res.status(404).json({

            message:"Meeting not found"

        });

    }

    meeting.outTime = req.body.outTime;

    saveMeetings(meetings);

    res.json({

        success:true

    });

});
app.get('/api/meetings/:id/approve', (req, res) => {
  const meetings = loadMeetings();
  const meeting = findMeetingById(meetings, req.params.id);
  if (!meeting || meeting.token !== req.query.token) {
    return res.status(404).send('Invalid approval link.');
  }

  meeting.status = 'Approved';
  saveMeetings(meetings);
  res.send('Meeting approved successfully.');
});

app.get('/api/meetings/:id/reject', (req, res) => {
  const meetings = loadMeetings();
  const meeting = findMeetingById(meetings, req.params.id);
  if (!meeting || meeting.token !== req.query.token) {
    return res.status(404).send('Invalid rejection link.');
  }

  meeting.status = 'Rejected';
  saveMeetings(meetings);
  res.send('Meeting rejected successfully.');
});

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
  console.log(`API base URL: ${BACKEND_BASE_URL}`);
});
