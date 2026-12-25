import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Container, Row, Col, Form, Button, Pagination, Spinner } from 'react-bootstrap';
import { Chip, Rating } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VerifiedIcon from '@mui/icons-material/Verified';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import api from '../utils/api';

const CATEGORIES = [
  'All',
  'Graphic Design',
  'Web Development',
  'UI/UX Design',
  'Mobile Development',
  'Data & Analytics',
  'Content Writing',
  'Digital Marketing',
  'Other',
];

export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'All',
    status: searchParams.get('status') || 'open',
    skill: '',
    minBudget: '',
  });

  const loadProjects = useCallback(async (page = 1, activeFilters = filters) => {
    setLoading(true);
    try {
      const { data } = await api.get('/projects', {
        params: {
          ...activeFilters,
          page,
          limit: 6,
        },
      });
      setProjects(data.projects || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProjects(1, filters);
  }, []); // eslint-disable-line

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchParams({
      ...(filters.search ? { search: filters.search } : {}),
      ...(filters.category !== 'All' ? { category: filters.category } : {}),
    });
    loadProjects(1, filters);
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Browse Projects</h2>
          <p className="text-muted mb-0">
            Find projects matching your skills and submit a custom proposal ({pagination.total} found)
          </p>
        </div>
      </div>

      <Form onSubmit={handleSearchSubmit} className="fh-card p-3 mb-4">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small fw-semibold">Search Keywords</Form.Label>
            <Form.Control
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="e.g. Logo, React, Bakery..."
            />
          </Col>
          <Col md={3}>
            <Form.Label className="small fw-semibold">Category</Form.Label>
            <Form.Select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Label className="small fw-semibold">Status</Form.Label>
            <Form.Select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="open">Open Only</option>
              <option value="all">All Statuses</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Label className="small fw-semibold">Min Budget ($)</Form.Label>
            <Form.Control
              type="number"
              min={0}
              value={filters.minBudget}
              onChange={(e) => setFilters({ ...filters, minBudget: e.target.value })}
              placeholder="e.g. 300"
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
      ) : projects.length === 0 ? (
        <div className="fh-card p-5 text-center text-muted">
          No projects matched your filters. Try broadening your search criteria.
        </div>
      ) : (
        <>
          <Row className="g-4">
            {projects.map((p) => (
              <Col md={6} key={p._id}>
                <div className="fh-card fh-card-hover p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div className="d-flex gap-2 flex-wrap">
                        <Chip label={p.category} size="small" color="primary" variant="outlined" />
                        <Chip
                          label={p.status.replace('_', ' ').toUpperCase()}
                          size="small"
                          color={p.status === 'open' ? 'success' : 'default'}
                        />
                      </div>
                      <span className="fw-bold text-success fs-6">
                        ${p.budgetMin} – ${p.budgetMax}
                      </span>
                    </div>

                    <h5 className="fw-bold mb-2">
                      <Link to={`/projects/${p._id}`} className="text-decoration-none text-dark">
                        {p.title}
                      </Link>
                    </h5>
                    <p className="text-muted small mb-3">
                      {p.description.length > 160 ? `${p.description.slice(0, 160)}...` : p.description}
                    </p>

                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {(p.skillsRequired || []).map((skill) => (
                        <Chip key={skill} label={skill} size="small" sx={{ bgcolor: '#f1f5f9' }} />
                      ))}
                    </div>
                  </div>

                  <div className="border-top pt-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div className="small text-muted d-flex align-items-center gap-2">
                      <span className="fw-semibold text-dark">
                        {p.client?.company || p.client?.name}
                      </span>
                      {p.client?.isVerified && <VerifiedIcon color="primary" sx={{ fontSize: 16 }} />}
                      <Rating value={p.client?.rating || 4.8} size="small" precision={0.1} readOnly />
                    </div>
                    <div className="d-flex align-items-center gap-3">
                      <span className="small text-muted d-flex align-items-center gap-1">
                        <AccessTimeIcon sx={{ fontSize: 15 }} /> {p.duration}
                      </span>
                      <Button as={Link} to={`/projects/${p._id}`} variant="outline-primary" size="sm">
                        View & Bid ({p.bidCount})
                      </Button>
                    </div>
                  </div>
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
                    onClick={() => loadProjects(idx + 1, filters)}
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
