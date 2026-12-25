const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const path = require('node:path');
const fs = require('node:fs');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_freelancehub';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/freelancehub_test_db';

const app = require('../app');
const User = require('../models/User');
const Project = require('../models/Project');
const Bid = require('../models/Bid');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const Review = require('../models/Review');
const Transaction = require('../models/Transaction');
const Dispute = require('../models/Dispute');

let server;
let baseUrl;

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Bid.deleteMany({}),
    Chat.deleteMany({}),
    Message.deleteMany({}),
    Review.deleteMany({}),
    Transaction.deleteMany({}),
    Dispute.deleteMany({}),
  ]);

  // Seed one admin for admin verification/dispute tests
  await User.create({
    name: 'Test Admin',
    email: 'admin@test.com',
    password: 'Password123!',
    role: 'admin',
    isVerified: true,
    verificationStatus: 'verified',
  });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Full end-to-end FreelanceHub workflow: Auth, RBAC, Project, Bidding, Chat, File Upload, Review, Admin Verification & Dispute', async () => {
  // 1. Register Client & Freelancer + Login Admin
  const clientReg = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Bakery Owner',
      email: 'bakery@test.com',
      password: 'Password123!',
      role: 'client',
      company: 'Sugar Rush Test',
    }),
  }).then((r) => r.json());
  assert.equal(clientReg.success, true);
  assert.ok(clientReg.token);
  const clientToken = clientReg.token;

  const freelancerReg = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Sarah Designer',
      email: 'sarah@test.com',
      password: 'Password123!',
      role: 'freelancer',
      skills: 'Logo Design, Illustrator',
    }),
  }).then((r) => r.json());
  assert.equal(freelancerReg.success, true);
  const freelancerToken = freelancerReg.token;
  const freelancerId = freelancerReg.user._id;

  const adminLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@test.com', password: 'Password123!' }),
  }).then((r) => r.json());
  assert.equal(adminLogin.success, true);
  const adminToken = adminLogin.token;

  // 2. Role-based permissions check: freelancer cannot access admin analytics or post client project
  const forbiddenAdmin = await fetch(`${baseUrl}/admin/analytics`, {
    headers: { Authorization: `Bearer ${freelancerToken}` },
  });
  assert.equal(forbiddenAdmin.status, 403);

  const forbiddenProject = await fetch(`${baseUrl}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${freelancerToken}`,
    },
    body: JSON.stringify({ title: 'X', description: 'Y', budgetMin: 10, budgetMax: 20 }),
  });
  assert.equal(forbiddenProject.status, 403);

  // 3. Admin verifies freelancer
  const verifyRes = await fetch(`${baseUrl}/admin/users/${freelancerId}/verify`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ verificationStatus: 'verified' }),
  }).then((r) => r.json());
  assert.equal(verifyRes.success, true);
  assert.equal(verifyRes.user.isVerified, true);

  // 4. Client posts project
  const projectRes = await fetch(`${baseUrl}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({
      title: 'Logo Redesign',
      description: 'Need a modern bakery logo',
      category: 'Graphic Design',
      skillsRequired: 'Logo Design, Branding',
      budgetMin: 300,
      budgetMax: 500,
      duration: '1 week',
    }),
  }).then((r) => r.json());
  assert.equal(projectRes.success, true);
  const projectId = projectRes.project._id;

  // 5. Freelancer browses projects with pagination & submits bid
  const browseRes = await fetch(`${baseUrl}/projects?category=Graphic%20Design&page=1&limit=5`).then((r) => r.json());
  assert.equal(browseRes.success, true);
  assert.equal(browseRes.projects.length, 1);

  const bidRes = await fetch(`${baseUrl}/bids/project/${projectId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${freelancerToken}`,
    },
    body: JSON.stringify({
      amount: 400,
      deliveryDuration: '5 days',
      coverLetter: 'I can craft an iconic logo for your bakery!',
    }),
  }).then((r) => r.json());
  assert.equal(bidRes.success, true);
  const bidId = bidRes.bid._id;

  // 6. Client shortlists then accepts bid -> creates escrow & chat
  const shortlistRes = await fetch(`${baseUrl}/bids/${bidId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({ status: 'shortlisted' }),
  }).then((r) => r.json());
  assert.equal(shortlistRes.bid.status, 'shortlisted');

  const acceptRes = await fetch(`${baseUrl}/bids/${bidId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({ status: 'accepted' }),
  }).then((r) => r.json());
  assert.equal(acceptRes.bid.status, 'accepted');

  // 7. Chat communication & pagination
  const chatsRes = await fetch(`${baseUrl}/chats`, {
    headers: { Authorization: `Bearer ${freelancerToken}` },
  }).then((r) => r.json());
  assert.equal(chatsRes.chats.length, 1);
  const chatId = chatsRes.chats[0]._id;

  const msgRes = await fetch(`${baseUrl}/chats/${chatId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${freelancerToken}`,
    },
    body: JSON.stringify({ content: 'Starting the logo concepts today!' }),
  }).then((r) => r.json());
  assert.equal(msgRes.success, true);

  const historyRes = await fetch(`${baseUrl}/chats/${chatId}/messages?page=1&limit=10`, {
    headers: { Authorization: `Bearer ${clientToken}` },
  }).then((r) => r.json());
  assert.equal(historyRes.messages.length, 1);

  // 8. File upload & work submission by Freelancer
  const form = new FormData();
  form.append('message', 'Final logo SVG uploaded');
  const svgBlob = new Blob(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], { type: 'image/svg+xml' });
  form.append('files', svgBlob, 'final-logo.svg');

  const submitRes = await fetch(`${baseUrl}/projects/${projectId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${freelancerToken}` },
    body: form,
  }).then((r) => r.json());
  assert.equal(submitRes.success, true);
  assert.equal(submitRes.project.status, 'submitted');
  assert.equal(submitRes.project.submissions[0].files.length, 1);

  // Cleanup uploaded test file
  const uploadedFilePath = path.join(__dirname, '..', 'uploads', submitRes.project.submissions[0].files[0].filename);
  if (fs.existsSync(uploadedFilePath)) {
    fs.unlinkSync(uploadedFilePath);
  }

  // 9. Client approves submission -> releases escrow & completes project
  const approveRes = await fetch(`${baseUrl}/projects/${projectId}/review-submission`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({ action: 'approve', feedback: 'Great work!' }),
  }).then((r) => r.json());
  assert.equal(approveRes.success, true);
  assert.equal(approveRes.project.status, 'completed');

  // 10. Client leaves 5-star review
  const reviewRes = await fetch(`${baseUrl}/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({ projectId, rating: 5, comment: 'Outstanding logo!' }),
  }).then((r) => r.json());
  assert.equal(reviewRes.success, true);

  // 11. Dispute & Admin resolution flow on a second project
  const p2 = await fetch(`${baseUrl}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({
      title: 'Web App Bugfix',
      description: 'Fix login bug',
      budgetMin: 100,
      budgetMax: 200,
      duration: '3 days',
    }),
  }).then((r) => r.json());

  const b2 = await fetch(`${baseUrl}/bids/project/${p2.project._id}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${freelancerToken}`,
    },
    body: JSON.stringify({ amount: 150, deliveryDuration: '2 days', coverLetter: 'Ready to help' }),
  }).then((r) => r.json());

  await fetch(`${baseUrl}/bids/${b2.bid._id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({ status: 'accepted' }),
  });

  const disputeRes = await fetch(`${baseUrl}/disputes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${clientToken}`,
    },
    body: JSON.stringify({
      projectId: p2.project._id,
      reason: 'Missed Deadline',
      description: 'No response for 3 days',
    }),
  }).then((r) => r.json());
  assert.equal(disputeRes.success, true);

  const resolveRes = await fetch(`${baseUrl}/admin/disputes/${disputeRes.dispute._id}/resolve`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      status: 'resolved_client',
      adminResolution: 'Refunded client escrow due to missed deadline',
    }),
  }).then((r) => r.json());
  assert.equal(resolveRes.success, true);
  assert.equal(resolveRes.dispute.status, 'resolved_client');

  const analyticsRes = await fetch(`${baseUrl}/admin/analytics`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  }).then((r) => r.json());
  assert.equal(analyticsRes.success, true);
  assert.equal(analyticsRes.stats.totalProjects, 2);
});
