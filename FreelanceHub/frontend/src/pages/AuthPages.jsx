import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { Chip, Divider } from '@mui/material';
import { toast } from 'react-toastify';
import { loginUser, registerUser, clearAuthError } from '../store/authSlice';
import { fetchNotifications } from '../store/notificationSlice';

const DEMO_ACCOUNTS = [
  { label: 'Sarah (Freelancer)', email: 'sarah@freelancehub.com', role: 'freelancer' },
  { label: 'Alex (MERN Dev)', email: 'alex@freelancehub.com', role: 'freelancer' },
  { label: 'Sugar Rush (Client)', email: 'sugarrush@freelancehub.com', role: 'client' },
  { label: 'NovaCloud (Client)', email: 'client@freelancehub.com', role: 'client' },
  { label: 'Admin', email: 'admin@freelancehub.com', role: 'admin' },
];

export function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, user } = useSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(res)) {
      dispatch(fetchNotifications());
      toast.success(`Welcome back, ${res.payload.user.name}!`);
      navigate(res.payload.user.role === 'admin' ? '/admin' : '/dashboard');
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={6} lg={5}>
          <div className="fh-card p-4 p-md-5">
            <h3 className="fw-bold mb-1">Sign in to FreelanceHub</h3>
            <p className="text-muted small mb-4">Access your Client, Freelancer, or Admin workspace.</p>

            {error && <Alert variant="danger">{error}</Alert>}

            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold small">Email Address</Form.Label>
                <Form.Control
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </Form.Group>
              <Form.Group className="mb-4">
                <Form.Label className="fw-semibold small">Password</Form.Label>
                <Form.Control
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </Form.Group>
              <Button type="submit" variant="primary" className="w-100 fw-semibold py-2" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </Form>

            <Divider className="my-4">Quick Demo Accounts</Divider>
            <div className="d-flex flex-wrap gap-2 justify-content-center">
              {DEMO_ACCOUNTS.map((acc) => (
                <Chip
                  key={acc.email}
                  label={acc.label}
                  onClick={() => fillDemo(acc.email)}
                  size="small"
                  clickable
                  color={acc.role === 'admin' ? 'secondary' : acc.role === 'client' ? 'primary' : 'success'}
                  variant="outlined"
                />
              ))}
            </div>
            <p className="text-center text-muted small mt-2 mb-0">
              Click a demo chip above to autofill credentials, then press Sign In.
            </p>

            <div className="text-center mt-4 small">
              New to FreelanceHub? <Link to="/register">Create an account</Link>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, user } = useSelector((state) => state.auth);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'freelancer',
    title: '',
    company: '',
    skills: '',
    hourlyRate: 40,
    bio: '',
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(registerUser(form));
    if (registerUser.fulfilled.match(res)) {
      toast.success('Account created! Welcome to FreelanceHub.');
      navigate('/dashboard');
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <div className="fh-card p-4 p-md-5">
            <h3 className="fw-bold mb-1">Create your FreelanceHub Account</h3>
            <p className="text-muted small mb-4">Join SB Works as a Client or Freelancer.</p>

            {error && <Alert variant="danger">{error}</Alert>}

            <Form onSubmit={handleSubmit}>
              <Row className="g-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Full Name *</Form.Label>
                    <Form.Control
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Sarah Jenkins"
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Account Role *</Form.Label>
                    <Form.Select
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    >
                      <option value="freelancer">Freelancer (Find Work & Bid)</option>
                      <option value="client">Client (Post Projects & Hire)</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Email *</Form.Label>
                    <Form.Control
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@example.com"
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Password *</Form.Label>
                    <Form.Control
                      type="password"
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Min 6 characters"
                    />
                  </Form.Group>
                </Col>

                {form.role === 'client' ? (
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="fw-semibold small">Company / Brand Name</Form.Label>
                      <Form.Control
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        placeholder="e.g. Sugar Rush Bakery"
                      />
                    </Form.Group>
                  </Col>
                ) : (
                  <>
                    <Col md={8}>
                      <Form.Group>
                        <Form.Label className="fw-semibold small">Professional Headline</Form.Label>
                        <Form.Control
                          value={form.title}
                          onChange={(e) => setForm({ ...form, title: e.target.value })}
                          placeholder="e.g. Full-Stack MERN Developer"
                        />
                      </Form.Group>
                    </Col>
                    <Col md={4}>
                      <Form.Group>
                        <Form.Label className="fw-semibold small">Hourly Rate ($)</Form.Label>
                        <Form.Control
                          type="number"
                          min={5}
                          value={form.hourlyRate}
                          onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="fw-semibold small">Skills (comma-separated)</Form.Label>
                        <Form.Control
                          value={form.skills}
                          onChange={(e) => setForm({ ...form, skills: e.target.value })}
                          placeholder="React.js, Node.js, Logo Design, Figma"
                        />
                      </Form.Group>
                    </Col>
                  </>
                )}

                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Short Bio</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                      placeholder="Tell clients or freelancers about your background..."
                    />
                  </Form.Group>
                </Col>
              </Row>

              <Button type="submit" variant="primary" className="w-100 fw-semibold py-2 mt-4" disabled={loading}>
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </Form>

            <div className="text-center mt-4 small">
              Already have an account? <Link to="/login">Sign in</Link>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
