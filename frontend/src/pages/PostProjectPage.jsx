import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import api, { invalidateApiCache } from '../utils/api';

const CATEGORIES = [
  'Graphic Design',
  'Web Development',
  'UI/UX Design',
  'Mobile Development',
  'Data & Analytics',
  'Content Writing',
  'Digital Marketing',
  'Video & Animation',
  'Other',
];

export default function PostProjectPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category: 'Graphic Design',
    description: '',
    skillsRequired: '',
    budgetType: 'fixed',
    budgetMin: 300,
    budgetMax: 600,
    duration: '1 week',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Number(form.budgetMax) < Number(form.budgetMin)) {
      toast.error('Maximum budget must be greater than or equal to minimum budget.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      Array.from(files).forEach((f) => fd.append('referenceFiles', f));

      const { data } = await api.post('/projects', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      invalidateApiCache('/projects');
      toast.success('Project published! Freelancers can now submit bids.');
      navigate(`/projects/${data.project._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish project');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col lg={8}>
          <div className="fh-card p-4 p-md-5">
            <h2 className="fw-bold mb-1">Post a New Project</h2>
            <p className="text-muted small mb-4">
              Describe your scope, duration, pricing, and attach reference materials for freelancers.
            </p>

            <Form onSubmit={handleSubmit}>
              <Row className="g-3">
                <Col md={8}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Project Title *</Form.Label>
                    <Form.Control
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Logo Redesign for Sugar Rush Bakery"
                    />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Category *</Form.Label>
                    <Form.Select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>

                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Detailed Project Description *</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={5}
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Explain brand identity, target audience, technical requirements, and expected deliverables..."
                    />
                  </Form.Group>
                </Col>

                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Required Skills (comma-separated)</Form.Label>
                    <Form.Control
                      value={form.skillsRequired}
                      onChange={(e) => setForm({ ...form, skillsRequired: e.target.value })}
                      placeholder="Logo Design, Figma, React.js, Node.js"
                    />
                  </Form.Group>
                </Col>

                <Col md={3}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Pricing Model</Form.Label>
                    <Form.Select
                      value={form.budgetType}
                      onChange={(e) => setForm({ ...form, budgetType: e.target.value })}
                    >
                      <option value="fixed">Fixed Price</option>
                      <option value="hourly">Hourly</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Min Budget ($) *</Form.Label>
                    <Form.Control
                      type="number"
                      min={10}
                      required
                      value={form.budgetMin}
                      onChange={(e) => setForm({ ...form, budgetMin: e.target.value })}
                    />
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Max Budget ($) *</Form.Label>
                    <Form.Control
                      type="number"
                      min={10}
                      required
                      value={form.budgetMax}
                      onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
                    />
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">Duration *</Form.Label>
                    <Form.Control
                      required
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      placeholder="2 weeks"
                    />
                  </Form.Group>
                </Col>

                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="fw-semibold small">
                      Reference Materials / Brand Assets (optional, up to 5 files)
                    </Form.Label>
                    <Form.Control
                      type="file"
                      multiple
                      onChange={(e) => setFiles(e.target.files)}
                    />
                  </Form.Group>
                </Col>
              </Row>

              <div className="d-flex justify-content-end gap-2 mt-4">
                <Button variant="outline-secondary" onClick={() => navigate(-1)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting} className="px-4 fw-semibold">
                  {submitting ? 'Publishing...' : 'Publish Project'}
                </Button>
              </div>
            </Form>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
