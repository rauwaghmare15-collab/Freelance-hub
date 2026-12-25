import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Button, Badge } from 'react-bootstrap';
import { Chip, Rating } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SecurityIcon from '@mui/icons-material/Security';
import ForumIcon from '@mui/icons-material/Forum';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { cachedGet } from '../utils/api';

const CATEGORIES = [
  'Graphic Design',
  'Web Development',
  'UI/UX Design',
  'Mobile Development',
  'Data & Analytics',
  'Content Writing',
];

export default function LandingPage() {
  const [featuredProjects, setFeaturedProjects] = useState([]);

  useEffect(() => {
    cachedGet('/projects', { status: 'open', limit: 3 })
      .then((res) => setFeaturedProjects(res.projects || []))
      .catch(() => {});
  }, []);

  return (
    <div>
      <section className="fh-hero py-5 mb-5">
        <Container className="py-4">
          <Row className="align-items-center g-4">
            <Col lg={7}>
              <Badge bg="info" text="dark" className="mb-3 px-3 py-2 rounded-pill fw-semibold">
                FreelanceHub • SB Works MERN Ecosystem
              </Badge>
              <h1 className="display-5 fw-bold mb-3">
                Connect Clients with Skilled Freelancers Seamlessly.
              </h1>
              <p className="lead text-white-50 mb-4">
                Post projects, submit custom proposals with portfolio samples, collaborate in real-time
                chat, deliver files securely, and manage verified escrow payments—all in one platform.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Button as={Link} to="/projects" variant="light" size="lg" className="fw-semibold px-4">
                  <SearchIcon fontSize="small" className="me-1" /> Browse Active Projects
                </Button>
                <Button as={Link} to="/register" variant="outline-light" size="lg" className="fw-semibold px-4">
                  Join as Client or Freelancer
                </Button>
              </div>
            </Col>
            <Col lg={5}>
              <div className="bg-white text-dark rounded-4 p-4 shadow-lg">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-bold text-primary">How FreelanceHub Works</span>
                  <Chip label="Verified Workflow" color="success" size="small" />
                </div>
                <div className="d-flex flex-column gap-3 small">
                  <div className="d-flex gap-3 align-items-start">
                    <Badge bg="primary" className="rounded-circle p-2">1</Badge>
                    <div>
                      <strong>Find or Post Projects</strong>
                      <div className="text-muted">Filter by category, skills, budget, and duration.</div>
                    </div>
                  </div>
                  <div className="d-flex gap-3 align-items-start">
                    <Badge bg="primary" className="rounded-circle p-2">2</Badge>
                    <div>
                      <strong>Bid with Portfolio Confidence</strong>
                      <div className="text-muted">Attach stored portfolio samples & competitive pricing.</div>
                    </div>
                  </div>
                  <div className="d-flex gap-3 align-items-start">
                    <Badge bg="primary" className="rounded-circle p-2">3</Badge>
                    <div>
                      <strong>Real-Time Chat & File Delivery</strong>
                      <div className="text-muted">Collaborate live, submit files, and handle revisions.</div>
                    </div>
                  </div>
                  <div className="d-flex gap-3 align-items-start">
                    <Badge bg="success" className="rounded-circle p-2">4</Badge>
                    <div>
                      <strong>Escrow Release & Verified Reviews</strong>
                      <div className="text-muted">Admin-protected payments and trusted ratings.</div>
                    </div>
                  </div>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      <Container className="mb-5">
        <h3 className="fw-bold mb-3">Explore Popular Categories</h3>
        <div className="d-flex flex-wrap gap-2 mb-5">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              as={Link}
              to={`/projects?category=${encodeURIComponent(cat)}`}
              variant="outline-primary"
              className="rounded-pill px-3"
            >
              {cat}
            </Button>
          ))}
        </div>

        <Row className="g-4 mb-5">
          <Col md={3}>
            <div className="fh-card p-4 h-100">
              <SecurityIcon color="primary" fontSize="large" className="mb-2" />
              <h6 className="fw-bold">JWT Role Security</h6>
              <p className="text-muted small mb-0">
                Granular access control for Clients, Freelancers, and Admins with bcrypt encryption.
              </p>
            </div>
          </Col>
          <Col md={3}>
            <div className="fh-card p-4 h-100">
              <ForumIcon color="primary" fontSize="large" className="mb-2" />
              <h6 className="fw-bold">Real-Time Chat & Alerts</h6>
              <p className="text-muted small mb-0">
                Socket.IO messaging with paginated history and live notification updates.
              </p>
            </div>
          </Col>
          <Col md={3}>
            <div className="fh-card p-4 h-100">
              <CloudUploadIcon color="primary" fontSize="large" className="mb-2" />
              <h6 className="fw-bold">Deliverable Uploads</h6>
              <p className="text-muted small mb-0">
                Upload reference briefs and final project assets with built-in revision feedback.
              </p>
            </div>
          </Col>
          <Col md={3}>
            <div className="fh-card p-4 h-100">
              <VerifiedUserIcon color="success" fontSize="large" className="mb-2" />
              <h6 className="fw-bold">Admin Escrow & Disputes</h6>
              <p className="text-muted small mb-0">
                Verified onboarding, transaction audits, content moderation, and fair dispute handling.
              </p>
            </div>
          </Col>
        </Row>

        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="fw-bold mb-0">Featured Open Projects</h3>
          <Link to="/projects" className="text-decoration-none fw-semibold">
            View all projects →
          </Link>
        </div>
        <Row className="g-4">
          {featuredProjects.map((project) => (
            <Col md={4} key={project._id}>
              <div className="fh-card fh-card-hover p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <Chip label={project.category} size="small" color="primary" variant="outlined" />
                    <span className="fw-bold text-success">
                      ${project.budgetMin} – ${project.budgetMax}
                    </span>
                  </div>
                  <h5 className="fw-bold mb-2">{project.title}</h5>
                  <p className="text-muted small mb-3">
                    {project.description.slice(0, 120)}...
                  </p>
                </div>
                <div>
                  <div className="d-flex align-items-center justify-content-between mb-3 small text-muted">
                    <span>{project.client?.company || project.client?.name}</span>
                    <span className="d-flex align-items-center gap-1">
                      <Rating value={project.client?.rating || 4.8} precision={0.1} size="small" readOnly />
                    </span>
                  </div>
                  <Button as={Link} to={`/projects/${project._id}`} variant="primary" size="sm" className="w-100">
                    View Details & Bid ({project.bidCount} bids)
                  </Button>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      </Container>
    </div>
  );
}
