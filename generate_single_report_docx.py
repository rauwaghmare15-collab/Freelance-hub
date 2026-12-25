import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT


def create_report():
    doc = docx.Document()

    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    def add_title(text):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(text)
        r.bold = True
        r.font.size = Pt(20)
        r.font.color.rgb = RGBColor(37, 99, 235)
        p.paragraph_format.space_after = Pt(2)

    def add_subtitle(text):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(text)
        r.font.size = Pt(12.5)
        r.font.color.rgb = RGBColor(71, 85, 105)
        p.paragraph_format.space_after = Pt(18)

    def add_section_header(text):
        p = doc.add_paragraph()
        r = p.add_run(text)
        r.bold = True
        r.font.size = Pt(14)
        r.font.color.rgb = RGBColor(15, 23, 42)
        p.paragraph_format.space_before = Pt(16)
        p.paragraph_format.space_after = Pt(6)

    def add_sub_header(text):
        p = doc.add_paragraph()
        r = p.add_run(text)
        r.bold = True
        r.font.size = Pt(11.5)
        r.font.color.rgb = RGBColor(37, 99, 235)
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(4)

    def add_body_p(text):
        p = doc.add_paragraph()
        r = p.add_run(text)
        r.font.size = Pt(10)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.line_spacing = 1.15
        return p

    def add_bullet(bold_prefix, text):
        p = doc.add_paragraph(style="List Bullet")
        if bold_prefix:
            rb = p.add_run(bold_prefix)
            rb.bold = True
            rb.font.size = Pt(10)
        rt = p.add_run(text)
        rt.font.size = Pt(10)
        p.paragraph_format.space_after = Pt(3)

    def add_code_block(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(6)
        r = p.add_run(text)
        r.font.name = "Consolas"
        r.font.size = Pt(8.5)
        r.font.color.rgb = RGBColor(30, 41, 59)

    def create_table(headers, data, col_widths=None):
        table = doc.add_table(rows=len(data) + 1, cols=len(headers))
        table.style = "Table Grid"
        table.alignment = WD_TABLE_ALIGNMENT.CENTER

        for i, h in enumerate(headers):
            cell = table.rows[0].cells[i]
            r = cell.paragraphs[0].add_run(h)
            r.bold = True
            r.font.size = Pt(9)
            if col_widths and i < len(col_widths):
                cell.width = Inches(col_widths[i])

        for r_idx, row_vals in enumerate(data):
            row = table.rows[r_idx + 1]
            for c_idx, val in enumerate(row_vals):
                cell = row.cells[c_idx]
                r = cell.paragraphs[0].add_run(str(val))
                r.font.size = Pt(8.5)
                if c_idx == 0:
                    r.bold = True
                if col_widths and c_idx < len(col_widths):
                    cell.width = Inches(col_widths[c_idx])
        doc.add_paragraph()

    # Title
    add_title("FreelanceHub (SB Works) — Freelancing Platform")
    add_subtitle(
        "Comprehensive Project Audit, Software Architecture, and Implementation Report\n"
        "Built on the MERN Stack (MongoDB, Express.js, React.js, Node.js) + Socket.IO + Redux Toolkit"
    )

    # 1. INTRODUCTION
    add_section_header("INTRODUCTION")
    add_body_p(
        "FreelanceHub (SB Works) is a full-stack freelancing platform designed to connect clients and talented "
        "freelancers seamlessly across creative and technical domains. With an intuitive interface and modular backend, "
        "the application supports project posting, portfolio-backed bidding, real-time chat collaboration, file deliverable "
        "submissions, milestone-linked escrow payments, ratings and reviews, and administrative governance."
    )
    add_body_p(
        "The platform is engineered on a decoupled MERN ecosystem: React 18 (Vite) with Redux Toolkit, Bootstrap 5 + "
        "React-Bootstrap, Material UI (MUI v5), Recharts, and React-Toastify on the frontend; Node.js and Express 4 with "
        "Socket.IO, Multer, Compression, JWT, and bcryptjs on the backend; and MongoDB with Mongoose 8 schemas and optimized "
        "indexes for fast project, talent, and chat queries."
    )

    # 2. SCENARIO-BASED CASE STUDY
    add_section_header("SCENARIO-BASED CASE STUDY")
    add_sub_header("Background")
    add_body_p(
        "Independent freelancers and small businesses often rely on disconnected job boards, email attachments, and "
        "unprotected payment arrangements—leading to unvetted proposals, messy revision cycles, and payment insecurity."
    )
    add_sub_header("Illustrative User Scenario (Sarah & Sugar Rush Bakery)")
    add_body_p(
        "Sarah Jenkins, a graphic design graduate building her freelance career, browses FreelanceHub and discovers a "
        "project posted by local artisan bakery 'Sugar Rush' (Elena Vance) titled 'Logo Redesign for Sugar Rush Bakery' "
        "($350–$600, 10 days). Sarah reviews the bakery's reference assets, submits a $450 custom proposal attaching "
        "samples stored in her portfolio, and is shortlisted by Elena. They refine warm coral and gold design concepts "
        "in the integrated real-time Socket.IO chat inbox. Once accepted, escrow is funded automatically; Sarah uploads "
        "final deliverables via Multer, receives a 5-star review upon approval, and builds lasting credibility on her profile."
    )
    add_sub_header("Challenge and Proposed Solution")
    add_bullet("Structured Bidding & Portfolios: ", "Freelancers attach stored portfolio samples directly to bids; clients shortlist, reject, or accept.")
    add_bullet("Integrated Real-Time Collaboration: ", "Socket.IO chat rooms and notifications keep discussions and updates synchronized.")
    add_bullet("Protected Delivery & Escrow: ", "Accepting a bid funds escrow (10% platform fee); client approval releases net earnings.")
    add_bullet("Admin Trust & Governance: ", "Verified onboarding, automated content moderation, dispute arbitration, and Recharts analytics.")

    # 3. SYSTEM REQUIREMENTS
    add_section_header("SYSTEM REQUIREMENTS — SOFTWARE REQUIREMENTS")
    create_table(
        ["Software / Package", "Version", "Purpose"],
        [
            ("Node.js & npm", "v26.13.0 / v11.20.0", "JavaScript runtime and package management."),
            ("Express.js & Compression", "4.19.2 / 1.7.4", "RESTful API routing, middleware pipeline, and gzip response compression."),
            ("MongoDB & Mongoose", "MongoDB Server / 8.5.1", "NoSQL document storage, schema validation, and compound/text indexes."),
            ("Security (JWT & bcryptjs)", "9.0.2 / 2.4.3", "Stateless Bearer token auth and 10-round salted password hashing."),
            ("Multer & Socket.IO", "1.4.5-lts.1 / 4.7.5", "Multipart file uploads and JWT-authenticated real-time WebSockets."),
            ("React & Vite", "18.3.1 / 5.4.1", "Frontend SPA rendering and fast production bundling."),
            ("Redux Toolkit & Axios", "2.2.7 / 1.7.4", "Global auth/notification state and cached HTTP client with JWT interceptors."),
            ("Bootstrap 5 & Material UI", "5.3.3 / 5.16.7", "Responsive layout, forms, avatars, chips, ratings, and dialogs."),
            ("Recharts & React-Toastify", "2.12.7 / 10.0.5", "Admin/user analytics charts and live toast notifications."),
        ],
        [2.1, 1.4, 3.2],
    )

    add_section_header("SYSTEM REQUIREMENTS — HARDWARE AND FUNCTIONAL SCOPE")
    add_sub_header("1. Hardware Requirements")
    create_table(
        ["Component", "Minimum", "Recommended"],
        [
            ("Processor", "Dual-Core 2.0 GHz", "Quad-Core Intel i5 / Ryzen 5+"),
            ("Memory (RAM)", "4 GB", "8 GB – 16 GB"),
            ("Storage", "2 GB free space", "5 GB+ SSD for builds, uploads, and MongoDB"),
            ("Display", "1280 × 720", "1920 × 1080 Full HD"),
        ],
        [1.8, 2.2, 2.7],
    )

    add_sub_header("2. Functional Requirements")
    add_bullet("FR-1 Auth & RBAC: ", "JWT authentication, bcrypt hashing, and Client/Freelancer/Admin route guards.")
    add_bullet("FR-2 Client Modules: ", "Post projects with reference files, browse talent, shortlist/accept bids, review & approve deliverables.")
    add_bullet("FR-3 Freelancer Modules: ", "Filter paginated projects, submit portfolio-backed bids, manage profile/portfolio, upload deliverables.")
    add_bullet("FR-4 Shared Modules: ", "Real-time Socket.IO chat (paginated history + attachments), notifications, 5-star reviews, disputes.")
    add_bullet("FR-5 Admin Modules: ", "User verification/suspension, dispute arbitration, transaction audits, moderation queue, Recharts analytics.")

    add_sub_header("3. Non-Functional Requirements")
    add_bullet("Performance: ", "MongoDB text/compound indexes, paginated APIs, gzip compression, 7-day static upload cache, client GET cache.")
    add_bullet("Observability: ", "Structured backend logs (logs/app.log, logs/error.log) and frontend ErrorBoundary + client error logger.")

    # 4. TECHNICAL ARCHITECTURE
    add_section_header("TECHNICAL ARCHITECTURE")
    add_code_block(
        "+-----------------------------------------------------------------------------------+\n"
        "|                   PRESENTATION TIER: REACT 18 SPA (PORT 5173)                     |\n"
        "|  Redux Toolkit | React Router v6 | Axios (JWT + Cache) | Bootstrap 5 + MUI v5     |\n"
        "|  Recharts Analytics | React-Toastify | Socket.IO Client | ErrorBoundary           |\n"
        "+-----------------------------------------+-----------------------------------------+\n"
        "                                          | /api (REST) & /socket.io (WebSockets)\n"
        "                                          v\n"
        "+-----------------------------------------------------------------------------------+\n"
        "|              APPLICATION TIER: NODE.JS + EXPRESS 4 + SOCKET.IO (PORT 5000)        |\n"
        "|  Compression & CORS | protect / authorize RBAC | Multer Uploads | Moderation      |\n"
        "|  Controllers: Auth, User, Project, Bid, Chat, Review, Notification, Dispute, Admin|\n"
        "+-----------------------------------------+-----------------------------------------+\n"
        "                                          | Mongoose ODM 8.5\n"
        "                                          v\n"
        "+-----------------------------------------------------------------------------------+\n"
        "|                   DATA PERSISTENCE TIER: MONGODB (freelancehub_db)                |\n"
        "|  Users | Projects | Bids | Chats | Messages | Reviews | Transactions | Disputes   |\n"
        "|  Notifications (Indexed for project search, talent search & chat pagination)      |\n"
        "+-----------------------------------------------------------------------------------+"
    )

    # 5. ENTITY-RELATIONSHIP DIAGRAM & DATA DICTIONARY
    add_section_header("DATABASE ENTITIES AND DATA DICTIONARY")
    create_table(
        ["Collection / Model", "Key Fields & Indexes", "Purpose"],
        [
            ("User (users)", "name, email (unique), password (hashed), role, skills, portfolio[], isVerified, verificationStatus, isSuspended, rating, reviewCount; text & role/rating indexes.", "Clients, freelancers, and admins."),
            ("Project (projects)", "title, description, category, skillsRequired[], budgetMin/Max, duration, client, selectedFreelancer, selectedBid, agreedAmount, status, referenceFiles[], submissions[], bidCount; text & status/category indexes.", "Project briefs, references, and deliverable submissions."),
            ("Bid (bids)", "project, freelancer, amount, deliveryDuration, coverLetter, attachedPortfolioItems[], status; unique index {project, freelancer}.", "Custom proposals and shortlisting state."),
            ("Chat & Message", "Chat: project, participants[], lastMessage. Message: chat, sender, content, attachments[], isFlagged; index {chat, createdAt: -1}.", "Real-time conversations and paginated history."),
            ("Review (reviews)", "project, reviewer, reviewee, rating (1-5), comment, reviewerRole; unique index {project, reviewer}.", "Post-completion ratings and testimonials."),
            ("Transaction (transactions)", "project, client, freelancer, amount, platformFee, netAmount, type, status (held/completed/flagged/refunded), referenceId.", "Escrow holds, releases, and admin audits."),
            ("Notification & Dispute", "Notification: recipient, type, title, message, link, isRead. Dispute: project, raisedBy, againstUser, reason, status, adminResolution.", "Live alerts and formal dispute arbitration."),
        ],
        [1.5, 3.3, 1.9],
    )

    # 6. ROLES AND LIFECYCLE
    add_section_header("ROLES AND RESPONSIBILITIES")
    add_sub_header("1. Client")
    add_bullet("Post & Manage Projects: ", "Define description, duration, pricing, required skills, and upload reference files.")
    add_bullet("Select Talent: ", "Browse verified freelancer portfolios, shortlist candidates, chat live, and accept a proposal to fund escrow.")
    add_bullet("Review & Rate: ", "Inspect uploaded deliverables, request revisions or approve to release payment, and leave a review.")

    add_sub_header("2. Freelancer")
    add_bullet("Profile & Portfolio: ", "Maintain skills, hourly rate, bio, and upload visual portfolio samples.")
    add_bullet("Discover & Bid: ", "Filter open projects by category/budget/keywords and submit proposals attaching portfolio samples.")
    add_bullet("Deliver & Collaborate: ", "Chat in real time, upload completed deliverables via Multer, and build verified ratings.")

    add_sub_header("3. Administrator")
    add_bullet("Verification & Moderation: ", "Approve/reject onboarding verification, suspend accounts, and clear/audit flagged messages.")
    add_bullet("Disputes, Payments & Analytics: ", "Arbitrate disputes (refund client or release to freelancer), audit transactions, and inspect Recharts KPIs & error logs.")

    # 7. API ROUTE GROUPS & FRONTEND ROUTES
    add_section_header("BACKEND API & FRONTEND ARCHITECTURE")
    create_table(
        ["API Route Group", "Key Endpoints", "Access / Security"],
        [
            ("/api/auth", "POST /register, POST /login, GET /me", "Public signup/login; JWT protected /me"),
            ("/api/users", "GET /freelancers, GET /:id, PUT /me/profile, POST /me/portfolio, POST /me/verify-onboarding", "Public directory/profiles; JWT protected profile edits"),
            ("/api/projects", "GET /, GET /my, GET /:id, POST /, POST /:id/submit, POST /:id/review-submission", "Client create/review; Freelancer submit work"),
            ("/api/bids", "GET /my, GET /project/:id, POST /project/:id, PATCH /:bidId/status", "Freelancer bid; Client shortlist/accept/reject"),
            ("/api/chats", "GET /, POST /initiate, GET /:chatId/messages, POST /:chatId/messages", "Participant-restricted + moderation check"),
            ("/api/reviews & /disputes & /transactions", "POST /reviews, POST /disputes, GET /disputes/my, GET /transactions/my", "Participant-restricted JWT routes"),
            ("/api/notifications", "GET /, PATCH /read-all, PATCH /:id/read", "JWT protected personal notifications"),
            ("/api/admin", "GET /analytics, /users, /disputes, /transactions, /moderation; PATCH verify/resolve/review", "Strict authorize('admin') guard"),
        ],
        [1.8, 3.0, 1.9],
    )

    create_table(
        ["Frontend Route", "Page Component", "Description"],
        [
            ("/", "LandingPage", "Hero, 4-step workflow, category pills, featured open projects."),
            ("/projects & /projects/:id", "ProjectsPage & ProjectDetailPage", "Paginated search/filters, bidding, shortlisting, deliverables, reviews, disputes."),
            ("/post-project", "PostProjectPage", "Client project brief and reference file upload form."),
            ("/freelancers & /freelancers/:id", "FreelancersPage & FreelancerPublicProfilePage", "Talent directory and public portfolio + reviews showcase."),
            ("/dashboard & /profile", "DashboardPage & MyProfilePage", "Role workspace (projects, bids, transactions, Recharts) & portfolio manager."),
            ("/chat & /notifications", "ChatInboxPage & NotificationsPage", "Socket.IO real-time inbox with history pagination & notification center."),
            ("/admin", "AdminDashboardPage", "Recharts analytics, user verification, disputes, escrow audits, logs."),
        ],
        [1.8, 2.2, 2.7],
    )

    # 8. VERIFICATION & CONCLUSION
    add_section_header("IMPLEMENTATION VALIDATION & TEST SUMMARY")
    add_bullet("Database Seed (node seed.js): ", "Seeded 6 users (Sarah Jenkins, Sugar Rush Bakery, NovaCloud Labs, Alex Rivera, Priya Nair, Admin), 6 projects, bids, 2 chats, messages, review, 3 transactions, 1 open dispute, and notifications.")
    add_bullet("Automated Backend E2E Test (node tests/api.test.js): ", "1/1 full workflow integration test passed (1097ms) covering registration, bcrypt/JWT login, RBAC 403 checks, admin verification, project posting, bidding/shortlisting/accepting, paginated chat, Multer file upload, client approval/escrow release, review, and dispute arbitration.")
    add_bullet("Frontend Production Build (npm run build): ", "Vite production bundle built cleanly in 14.17s (1,072.31 kB JS / 321.60 kB gzip).")
    add_bullet("Live Browser Verification (http://localhost:5173): ", "Verified with zero console errors and zero failed network requests across /, /projects (category filtering), /login, /admin (3 Recharts charts, 5 users, 1 open dispute, 3 escrow transactions), /dashboard, /profile, and /chat.")

    add_section_header("CONCLUSION")
    add_body_p(
        "FreelanceHub (SB Works) successfully delivers a complete, secure, and real-time MERN freelancing marketplace "
        "covering project discovery, portfolio-backed bidding, Socket.IO collaboration, Multer file delivery, escrow "
        "protection, and administrative analytics."
    )

    out_paths = [
        r"D:\FreelanceHub\Documentation\Project Report\FreelanceHub_Complete_Project_Report.docx",
        r"D:\FreelanceHub\reports\FreelanceHub_Complete_Project_Report.docx",
    ]
    for p in out_paths:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        doc.save(p)
        print("Saved:", p)


if __name__ == "__main__":
    create_report()
