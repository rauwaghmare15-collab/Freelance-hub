require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Bid = require('./models/Bid');
const Chat = require('./models/Chat');
const Message = require('./models/Message');
const Review = require('./models/Review');
const Transaction = require('./models/Transaction');
const Notification = require('./models/Notification');
const Dispute = require('./models/Dispute');

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Bid.deleteMany({}),
    Chat.deleteMany({}),
    Message.deleteMany({}),
    Review.deleteMany({}),
    Transaction.deleteMany({}),
    Notification.deleteMany({}),
    Dispute.deleteMany({}),
  ]);

  // 1. Create Users (Admin, Clients, Freelancers)
  const admin = await User.create({
    name: 'Syed Abul Arshad (Admin)',
    email: 'admin@freelancehub.com',
    password: 'Password123!',
    role: 'admin',
    title: 'Platform Trust & Operations Lead',
    company: 'FreelanceHub / SB Works',
    bio: 'Ensuring platform integrity, verified onboarding, escrow safety, and fair dispute resolution.',
    isVerified: true,
    verificationStatus: 'verified',
  });

  const sugarRush = await User.create({
    name: 'Elena Vance',
    email: 'sugarrush@freelancehub.com',
    password: 'Password123!',
    role: 'client',
    title: 'Founder & Head Baker',
    company: 'Sugar Rush Bakery',
    bio: 'Local artisan bakery specializing in custom cakes, pastries, and specialty coffee.',
    location: 'Austin, TX',
    isVerified: true,
    verificationStatus: 'verified',
    rating: 4.9,
    reviewCount: 3,
    completedProjects: 2,
    totalSpent: 1650,
  });

  const techCorp = await User.create({
    name: 'David Kim',
    email: 'client@freelancehub.com',
    password: 'Password123!',
    role: 'client',
    title: 'VP of Engineering',
    company: 'NovaCloud Labs',
    bio: 'Building cloud-native SaaS products and looking for top full-stack and UI/UX talent.',
    location: 'San Francisco, CA',
    isVerified: true,
    verificationStatus: 'verified',
    rating: 4.8,
    reviewCount: 4,
    completedProjects: 3,
    totalSpent: 4800,
  });

  const sarah = await User.create({
    name: 'Sarah Jenkins',
    email: 'sarah@freelancehub.com',
    password: 'Password123!',
    role: 'freelancer',
    title: 'Brand Identity & Graphic Designer',
    bio: 'Recent graphic design graduate passionate about crafting memorable logos, packaging, and modern visual identities for small businesses and startups.',
    skills: ['Logo Design', 'Brand Identity', 'Illustrator', 'Figma', 'Typography', 'Packaging'],
    hourlyRate: 45,
    location: 'Portland, OR',
    isVerified: true,
    verificationStatus: 'verified',
    rating: 4.9,
    reviewCount: 2,
    completedProjects: 2,
    totalEarnings: 1125,
    portfolio: [
      {
        title: 'Artisan Cafe Brand Refresh',
        description: 'Complete logo suite, menu typography, and coffee cup sleeve identity.',
        category: 'Graphic Design',
        fileUrl: '/uploads/sugar-rush-concept.svg',
      },
      {
        title: 'Minimalist SaaS Icon System',
        description: 'Custom 48-icon vector set designed in Figma and exported as optimized SVGs.',
        category: 'UI/UX Design',
        fileUrl: '/uploads/mern-ui-sample.svg',
      },
    ],
  });

  const alex = await User.create({
    name: 'Alex Rivera',
    email: 'alex@freelancehub.com',
    password: 'Password123!',
    role: 'freelancer',
    title: 'Senior Full-Stack MERN Developer',
    bio: '6+ years building scalable React, Node.js, Express, and MongoDB applications with JWT security and Socket.IO real-time features.',
    skills: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Redux Toolkit', 'Socket.IO', 'Material UI'],
    hourlyRate: 70,
    location: 'Seattle, WA',
    isVerified: true,
    verificationStatus: 'verified',
    rating: 4.8,
    reviewCount: 3,
    completedProjects: 4,
    totalEarnings: 5400,
    portfolio: [
      {
        title: 'SaaS Analytics & Billing Dashboard',
        description: 'Full-stack MERN dashboard with Recharts visualizations and role-based JWT auth.',
        category: 'Web Development',
        fileUrl: '/uploads/mern-ui-sample.svg',
      },
    ],
  });

  const priya = await User.create({
    name: 'Priya Nair',
    email: 'priya@freelancehub.com',
    password: 'Password123!',
    role: 'freelancer',
    title: 'UI/UX Product Designer',
    bio: 'Human-centered mobile and web interfaces with clean design systems in Figma.',
    skills: ['UI/UX Design', 'Figma', 'Prototyping', 'Design Systems', 'Bootstrap'],
    hourlyRate: 55,
    location: 'Bengaluru, IN',
    isVerified: false,
    verificationStatus: 'pending',
    verificationNotes: 'Submitted design portfolio and Behance credentials for onboarding verification.',
    rating: 4.7,
    reviewCount: 1,
    completedProjects: 1,
    totalEarnings: 650,
  });

  // 2. Create Projects
  const pLogo = await Project.create({
    title: 'Logo Redesign for Sugar Rush Bakery',
    description:
      'Sugar Rush is an artisan bakery seeking a vibrant, warm, and memorable logo redesign that captures our brand identity for storefronts, pastry boxes, and social media. Target audience: young professionals and families who love handcrafted desserts.',
    category: 'Graphic Design',
    skillsRequired: ['Logo Design', 'Brand Identity', 'Illustrator', 'Figma'],
    budgetType: 'fixed',
    budgetMin: 350,
    budgetMax: 600,
    duration: '10 days',
    client: sugarRush._id,
    status: 'open',
    bidCount: 2,
    referenceFiles: [
      {
        originalName: 'sugar-rush-brand-guide.svg',
        filename: 'sugar-rush-concept.svg',
        path: '/uploads/sugar-rush-concept.svg',
        mimetype: 'image/svg+xml',
        size: 720,
      },
    ],
  });

  const pMern = await Project.create({
    title: 'Build Customer Portal with React, Redux & Node.js',
    description:
      'Looking for an experienced MERN stack developer to build a secure customer analytics and invoice portal with JWT authentication, paginated tables, and real-time notifications.',
    category: 'Web Development',
    skillsRequired: ['React.js', 'Node.js', 'MongoDB', 'Express.js', 'Redux Toolkit', 'Material UI'],
    budgetType: 'fixed',
    budgetMin: 1500,
    budgetMax: 2500,
    duration: '4 weeks',
    client: techCorp._id,
    selectedFreelancer: alex._id,
    agreedAmount: 1900,
    status: 'submitted',
    bidCount: 1,
    submissions: [
      {
        freelancer: alex._id,
        message: 'Completed the React + MUI frontend and Express/MongoDB APIs with JWT role protection and Recharts graphs. Preview attached!',
        files: [
          {
            originalName: 'mern-portal-preview.svg',
            filename: 'mern-ui-sample.svg',
            path: '/uploads/mern-ui-sample.svg',
            mimetype: 'image/svg+xml',
            size: 680,
          },
        ],
        status: 'pending_review',
      },
    ],
  });

  const pCompleted = await Project.create({
    title: 'Seasonal Pastry Menu & Packaging Graphics',
    description: 'Design print-ready tri-fold menu and box stickers for Sugar Rush autumn collection.',
    category: 'Graphic Design',
    skillsRequired: ['Packaging', 'Typography', 'Illustrator'],
    budgetType: 'fixed',
    budgetMin: 400,
    budgetMax: 550,
    duration: '1 week',
    client: sugarRush._id,
    selectedFreelancer: sarah._id,
    agreedAmount: 500,
    status: 'completed',
    bidCount: 1,
    submissions: [
      {
        freelancer: sarah._id,
        message: 'Final print-ready SVG & PDF assets delivered with bleed margins.',
        files: [
          {
            originalName: 'autumn-pastry-identity.svg',
            filename: 'sugar-rush-concept.svg',
            path: '/uploads/sugar-rush-concept.svg',
            mimetype: 'image/svg+xml',
            size: 720,
          },
        ],
        status: 'approved',
        clientFeedback: 'Absolutely loved the warm color palette and clean typography!',
        reviewedAt: new Date(Date.now() - 86400000 * 5),
      },
    ],
  });

  const pMobile = await Project.create({
    title: 'Cross-Platform Delivery Tracking App UI/UX',
    description: 'Need interactive mobile wireframes and high-fidelity screens for a local courier delivery app.',
    category: 'UI/UX Design',
    skillsRequired: ['UI/UX Design', 'Figma', 'Prototyping'],
    budgetType: 'fixed',
    budgetMin: 700,
    budgetMax: 1200,
    duration: '2 weeks',
    client: techCorp._id,
    status: 'open',
    bidCount: 0,
  });

  const pData = await Project.create({
    title: 'E-Commerce Sales Forecasting & Cohort Dashboard',
    description: 'Analyze 12 months of CSV order data and build an interactive analytics report with KPI breakdowns.',
    category: 'Data & Analytics',
    skillsRequired: ['Data Visualization', 'Python', 'SQL', 'Recharts'],
    budgetType: 'fixed',
    budgetMin: 800,
    budgetMax: 1400,
    duration: '2 weeks',
    client: techCorp._id,
    selectedFreelancer: alex._id,
    agreedAmount: 1000,
    status: 'disputed',
    bidCount: 1,
  });

  const pContent = await Project.create({
    title: 'Technical Blog Series on Cloud Security & JWT Best Practices',
    description: 'Write 6 in-depth developer tutorials covering JWT rotation, bcrypt hashing, and Express API hardening.',
    category: 'Content Writing',
    skillsRequired: ['Technical Writing', 'Cybersecurity', 'Node.js'],
    budgetType: 'fixed',
    budgetMin: 450,
    budgetMax: 750,
    duration: '3 weeks',
    client: techCorp._id,
    status: 'open',
    bidCount: 0,
  });

  // 3. Create Bids
  await Bid.create({
    project: pLogo._id,
    freelancer: sarah._id,
    amount: 450,
    deliveryDuration: '7 days',
    coverLetter:
      'Hi Elena! I reviewed Sugar Rush’s existing marketing materials and would love to craft a fresh, appetizing brand mark that pops on both pastry boxes and Instagram. Attached is a recent cafe identity sample from my portfolio.',
    attachedPortfolioItems: [sarah.portfolio[0]],
    status: 'shortlisted',
    clientNotes: 'Love the cafe brand refresh sample — shortlisted for final chat!',
  });

  await Bid.create({
    project: pLogo._id,
    freelancer: priya._id,
    amount: 520,
    deliveryDuration: '10 days',
    coverLetter: 'I specialize in modern minimalist brand systems and can deliver 3 distinct logo directions.',
    status: 'pending',
  });

  const acceptedMernBid = await Bid.create({
    project: pMern._id,
    freelancer: alex._id,
    amount: 1900,
    deliveryDuration: '3 weeks',
    coverLetter: 'I have built several MERN portals using Redux Toolkit, Material UI, and JWT role guards.',
    attachedPortfolioItems: [alex.portfolio[0]],
    status: 'accepted',
  });
  pMern.selectedBid = acceptedMernBid._id;
  await pMern.save();

  const completedBid = await Bid.create({
    project: pCompleted._id,
    freelancer: sarah._id,
    amount: 500,
    deliveryDuration: '6 days',
    coverLetter: 'Excited to design your autumn pastry menu and packaging stickers!',
    status: 'accepted',
  });
  pCompleted.selectedBid = completedBid._id;
  await pCompleted.save();

  // 4. Chats & Messages
  const chat1 = await Chat.create({
    project: pLogo._id,
    participants: [sugarRush._id, sarah._id],
    lastMessage: 'Hi Sarah! Your shortlisted proposal looks great. Can we explore warm coral & gold tones?',
    lastMessageAt: new Date(Date.now() - 3600000 * 2),
  });

  await Message.insertMany([
    {
      chat: chat1._id,
      sender: sarah._id,
      content: 'Hi Elena, thank you for shortlisting my proposal for Sugar Rush Bakery! I can share 3 initial sketches by Thursday.',
      readBy: [sarah._id, sugarRush._id],
      createdAt: new Date(Date.now() - 3600000 * 4),
    },
    {
      chat: chat1._id,
      sender: sugarRush._id,
      content: 'Hi Sarah! Your shortlisted proposal looks great. Can we explore warm coral & gold tones?',
      readBy: [sugarRush._id],
      createdAt: new Date(Date.now() - 3600000 * 2),
    },
  ]);

  const chat2 = await Chat.create({
    project: pMern._id,
    participants: [techCorp._id, alex._id],
    lastMessage: 'Just uploaded the final build deliverables for your review!',
    lastMessageAt: new Date(Date.now() - 3600000),
  });

  await Message.insertMany([
    {
      chat: chat2._id,
      sender: techCorp._id,
      content: 'Hey Alex, please make sure the analytics endpoints support date pagination.',
      readBy: [techCorp._id, alex._id],
      createdAt: new Date(Date.now() - 86400000),
    },
    {
      chat: chat2._id,
      sender: alex._id,
      content: 'Just uploaded the final build deliverables for your review!',
      readBy: [alex._id],
      createdAt: new Date(Date.now() - 3600000),
    },
  ]);

  // 5. Reviews
  await Review.create({
    project: pCompleted._id,
    reviewer: sugarRush._id,
    reviewee: sarah._id,
    rating: 5,
    comment: 'Sarah delivered extraordinary artwork ahead of schedule. Our customers adore the new pastry boxes!',
    reviewerRole: 'client',
  });

  // 6. Transactions
  await Transaction.insertMany([
    {
      project: pCompleted._id,
      client: sugarRush._id,
      freelancer: sarah._id,
      amount: 500,
      platformFee: 50,
      netAmount: 450,
      type: 'release',
      status: 'completed',
      referenceId: 'FH-2026-1001',
      notes: 'Released upon Sugar Rush Bakery approval',
      reviewedByAdmin: true,
      createdAt: new Date(Date.now() - 86400000 * 18),
    },
    {
      project: pMern._id,
      client: techCorp._id,
      freelancer: alex._id,
      amount: 1900,
      platformFee: 190,
      netAmount: 1710,
      type: 'escrow',
      status: 'held',
      referenceId: 'FH-2026-1002',
      notes: 'Escrow funded for Customer Portal build',
      createdAt: new Date(Date.now() - 86400000 * 6),
    },
    {
      project: pData._id,
      client: techCorp._id,
      freelancer: alex._id,
      amount: 1000,
      platformFee: 100,
      netAmount: 900,
      type: 'escrow',
      status: 'flagged',
      referenceId: 'FH-2026-1003',
      notes: 'Held pending dispute review',
      createdAt: new Date(Date.now() - 86400000 * 3),
    },
  ]);

  // 7. Dispute
  await Dispute.create({
    project: pData._id,
    raisedBy: techCorp._id,
    againstUser: alex._id,
    reason: 'Scope Mismatch',
    description: 'Client requested an additional custom ML forecasting module beyond the initial cohort dashboard spec.',
    status: 'open',
  });

  // 8. Notifications
  await Notification.insertMany([
    {
      recipient: sarah._id,
      type: 'bid_shortlisted',
      title: 'Proposal Shortlisted!',
      message: 'Sugar Rush Bakery shortlisted your proposal for "Logo Redesign for Sugar Rush Bakery".',
      link: `/projects/${pLogo._id}`,
    },
    {
      recipient: techCorp._id,
      type: 'work_submitted',
      title: 'Deliverables Ready for Review',
      message: 'Alex Rivera submitted deliverables for "Build Customer Portal with React, Redux & Node.js".',
      link: `/projects/${pMern._id}`,
    },
    {
      recipient: admin._id,
      type: 'dispute_update',
      title: 'Open Dispute & Pending Verification',
      message: '1 open dispute and 1 pending freelancer verification require admin review.',
      link: '/admin',
    },
  ]);

  console.log('Seeded FreelanceHub (SB Works) database successfully!');
  console.log('Demo Accounts (Password for all: Password123!):');
  console.log('  Admin:      admin@freelancehub.com');
  console.log('  Client 1:   sugarrush@freelancehub.com (Sugar Rush Bakery)');
  console.log('  Client 2:   client@freelancehub.com (NovaCloud Labs)');
  console.log('  Freelancer: sarah@freelancehub.com (Sarah Jenkins - Graphic Designer)');
  console.log('  Freelancer: alex@freelancehub.com (Alex Rivera - MERN Developer)');
  console.log('  Pending:    priya@freelancehub.com (Priya Nair - Pending Verification)');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
