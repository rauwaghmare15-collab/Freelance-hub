import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Form, Button, Pagination, Spinner } from 'react-bootstrap';
import { Avatar, Chip, Rating } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import SearchIcon from '@mui/icons-material/Search';
import api from '../utils/api';

export default function FreelancersPage() {
  const [freelancers, setFreelancers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', skill: '', minRating: 0, verifiedOnly: 'false' });

  const loadFreelancers = async (page = 1, activeFilters = filters) => {
    setLoading(true);
    try {
      const { data } = await api.get('/users/freelancers', {
        params: { ...activeFilters, page, limit: 9 },
      });
      setFreelancers(data.freelancers || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFreelancers(1, filters);
  }, []); // eslint-disable-line

  const handleSubmit = (e) => {
    e.preventDefault();
    loadFreelancers(1, filters);
  };

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Freelancer Talent Directory</h2>
        <p className="text-muted mb-0">
          Browse verified creative & technical professionals ({pagination.total} profiles)
        </p>
      </div>

      <Form onSubmit={handleSubmit} className="fh-card p-3 mb-4">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small fw-semibold">Search Name or Bio</Form.Label>
            <Form.Control
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="e.g. Sarah, MERN, Graphic Design..."
            />
          </Col>
          <Col md={3}>
            <Form.Label className="small fw-semibold">Skill</Form.Label>
            <Form.Control
              value={filters.skill}
              onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
              placeholder="e.g. React.js, Logo Design"
            />
          </Col>
          <Col md={2}>
            <Form.Label className="small fw-semibold">Min Rating</Form.Label>
            <Form.Select
              value={filters.minRating}
              onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4.0+ Stars</option>
              <option value={4.5}>4.5+ Stars</option>
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Check
              type="switch"
              id="verified-switch"
              label="Verified Only"
              checked={filters.verifiedOnly === 'true'}
              onChange={(e) =>
                setFilters({ ...filters, verifiedOnly: e.target.checked ? 'true' : 'false' })
              }
              className="mb-2"
            />
          </Col>
          <Col md={1}>
            <Button type="submit" variant="primary" className="w-100">
              <SearchIcon fontSize="small" />
            </Button>
          </Col>
        </Row>
      </Form>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
        </div>
      ) : (
        <>
          <Row className="g-4">
            {freelancers.map((f) => (
              <Col md={6} lg={4} key={f._id}>
                <div className="fh-card fh-card-hover p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex align-items-center gap-3 mb-3">
                      <Avatar sx={{ width: 52, height: 52, bgcolor: '#2563eb' }}>
                        {f.name?.[0]?.toUpperCase()}
                      </Avatar>
                      <div>
                        <div className="fw-bold d-flex align-items-center gap-1">
                          {f.name}
                          {f.isVerified && <VerifiedIcon color="primary" sx={{ fontSize: 17 }} />}
                        </div>
                        <div className="small text-muted">{f.title}</div>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div className="d-flex align-items-center gap-1">
                        <Rating value={f.rating || 0} precision={0.1} size="small" readOnly />
                        <small className="text-muted">({f.reviewCount || 0})</small>
                      </div>
                      <span className="fw-bold text-success">${f.hourlyRate}/hr</span>
                    </div>

                    <p className="small text-muted mb-3">
                      {f.bio ? (f.bio.length > 110 ? `${f.bio.slice(0, 110)}...` : f.bio) : 'Ready for new projects.'}
                    </p>

                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {(f.skills || []).slice(0, 5).map((s) => (
                        <Chip key={s} label={s} size="small" sx={{ bgcolor: '#f1f5f9' }} />
                      ))}
                    </div>
                  </div>

                  <Button as={Link} to={`/freelancers/${f._id}`} variant="outline-primary" size="sm" className="w-100">
                    View Portfolio & Reviews
                  </Button>
                </div>
              </Col>
            ))}
          </Row>

          {pagination.pages > 1 && (
            <div className="d-flex justify-content-center mt-4">
              <Pagination>
                {[...Array(pagination.pages)].map((_, idx) => (
                  <Pagination.Item
                    key={idx + 1}
                    active={idx + 1 === pagination.page}
                    onClick={() => loadFreelancers(idx + 1, filters)}
                  >
                    {idx + 1}
                  </Pagination.Item>
                ))}
              </Pagination>
            </div>
          )}
        </>
      )}
    </Container>
  );
}
