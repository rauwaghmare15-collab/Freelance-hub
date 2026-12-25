import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Container, Row, Col, Table, Button, Spinner, Tabs, Tab } from 'react-bootstrap';
import { Chip } from '@mui/material';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from 'recharts';
import api from '../utils/api';

export default function DashboardPage() {
  const { user } = useSelector((state) => state.auth);
  const [projects, setProjects] = useState([]);
  const [bids, setBids] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const reqs = [
          api.get('/projects/my'),
          api.get('/transactions/my'),
          api.get('/disputes/my'),
        ];
        if (user?.role === 'freelancer') {
          reqs.push(api.get('/bids/my'));
        }
        const results = await Promise.all(reqs);
        setProjects(results[0].data.projects || []);
        setTransactions(results[1].data.transactions || []);
        setDisputes(results[2].data.disputes || []);
        if (results[3]) {
          setBids(results[3].data.bids || []);
        }
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, [user?.role]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  const isClient = user?.role === 'client';
  const totalTxAmount = transactions.reduce(
    (sum, t) => sum + (isClient ? t.amount : t.netAmount || t.amount),
    0
  );

  const chartData = [
    { name: 'Projects', count: projects.length },
    { name: 'Active', count: projects.filter((p) => ['open', 'in_progress', 'submitted'].includes(p.status)).length },
    { name: 'Completed', count: projects.filter((p) => p.status === 'completed').length },
    ...(isClient ? [] : [{ name: 'My Bids', count: bids.length }]),
  ];

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">
            {isClient ? 'Client Workspace' : 'Freelancer Workspace'} — {user?.name}
          </h2>
          <p className="text-muted mb-0">
            {isClient
              ? 'Post projects, shortlist proposals, review deliverables, and manage escrow.'
              : 'Track active contracts, submitted bids, earnings, and deliverables.'}
          </p>
        </div>
        <div className="d-flex gap-2">
          {isClient ? (
            <Button as={Link} to="/post-project" variant="primary" className="fw-semibold">
              + Post New Project
            </Button>
          ) : (
            <Button as={Link} to="/projects" variant="primary" className="fw-semibold">
              Browse Open Projects
            </Button>
          )}
          <Button as={Link} to="/chat" variant="outline-primary">
            Chat Inbox
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">{isClient ? 'Posted Projects' : 'Assigned Contracts'}</div>
            <div className="fs-2 fw-bold text-primary">{projects.length}</div>
          </div>
        </Col>
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">{isClient ? 'Completed Projects' : 'Submitted Proposals'}</div>
            <div className="fs-2 fw-bold text-success">
              {isClient ? projects.filter((p) => p.status === 'completed').length : bids.length}
            </div>
          </div>
        </Col>
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">{isClient ? 'Escrow & Spent' : 'Net Earnings / Escrow'}</div>
            <div className="fs-2 fw-bold text-dark">${totalTxAmount.toLocaleString()}</div>
          </div>
        </Col>
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">Account Verification</div>
            <div className="mt-2">
              <Chip
                label={user?.isVerified ? 'VERIFIED' : (user?.verificationStatus || 'PENDING').toUpperCase()}
                color={user?.isVerified ? 'success' : 'warning'}
              />
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
        <Col lg={8}>
          <div className="fh-card p-4 h-100">
            <Tabs defaultActiveKey="projects" className="mb-3">
              <Tab eventKey="projects" title={isClient ? `My Projects (${projects.length})` : `Active Contracts (${projects.length})`}>
                {projects.length === 0 ? (
                  <p className="text-muted py-3">
                    {isClient ? 'No projects posted yet.' : 'No awarded contracts yet. Start bidding on open projects!'}
                  </p>
                ) : (
                  <Table responsive hover className="align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Project</th>
                        <th>Category</th>
                        <th>Budget / Agreed</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map((p) => (
                        <tr key={p._id}>
                          <td className="fw-semibold">{p.title}</td>
                          <td><small>{p.category}</small></td>
                          <td className="text-success fw-semibold">
                            ${p.agreedAmount > 0 ? p.agreedAmount : `${p.budgetMin}-${p.budgetMax}`}
                          </td>
                          <td>
                            <Chip label={p.status.replace('_', ' ').toUpperCase()} size="small" />
                          </td>
                          <td className="text-end">
                            <Button as={Link} to={`/projects/${p._id}`} size="sm" variant="outline-primary">
                              Manage
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Tab>

              {!isClient && (
                <Tab eventKey="bids" title={`My Proposals (${bids.length})`}>
                  {bids.length === 0 ? (
                    <p className="text-muted py-3">You haven't submitted any bids yet.</p>
                  ) : (
                    <Table responsive hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Project</th>
                          <th>Bid Amount</th>
                          <th>Delivery</th>
                          <th>Status</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {bids.map((b) => (
                          <tr key={b._id}>
                            <td className="fw-semibold">{b.project?.title}</td>
                            <td className="text-success fw-semibold">${b.amount}</td>
                            <td>{b.deliveryDuration}</td>
                            <td>
                              <Chip
                                label={b.status.toUpperCase()}
                                size="small"
                                color={
                                  b.status === 'accepted'
                                    ? 'success'
                                    : b.status === 'shortlisted'
                                    ? 'warning'
                                    : 'default'
                                }
                              />
                            </td>
                            <td className="text-end">
                              {b.project?._id && (
                                <Button
                                  as={Link}
                                  to={`/projects/${b.project._id}`}
                                  size="sm"
                                  variant="outline-primary"
                                >
                                  Open
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Tab>
              )}

              <Tab eventKey="transactions" title={`Transactions (${transactions.length})`}>
                {transactions.length === 0 ? (
                  <p className="text-muted py-3">No payment transactions recorded yet.</p>
                ) : (
                  <Table responsive hover className="align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Reference</th>
                        <th>Project</th>
                        <th>Amount</th>
                        <th>Fee</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((t) => (
                        <tr key={t._id}>
                          <td><small className="font-monospace">{t.referenceId}</small></td>
                          <td>{t.project?.title}</td>
                          <td className="fw-semibold">${t.amount}</td>
                          <td className="text-muted">${t.platformFee}</td>
                          <td>
                            <Chip
                              label={t.status.toUpperCase()}
                              size="small"
                              color={t.status === 'completed' ? 'success' : t.status === 'held' ? 'warning' : 'error'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Tab>

              <Tab eventKey="disputes" title={`Disputes (${disputes.length})`}>
                {disputes.length === 0 ? (
                  <p className="text-muted py-3">No disputes raised.</p>
                ) : (
                  <Table responsive hover className="align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Project</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Resolution</th>
                      </tr>
                    </thead>
                    <tbody>
                      {disputes.map((d) => (
                        <tr key={d._id}>
                          <td>{d.project?.title}</td>
                          <td>{d.reason}</td>
                          <td><Chip label={d.status.replace('_', ' ').toUpperCase()} size="small" /></td>
                          <td><small className="text-muted">{d.adminResolution || 'Pending admin review'}</small></td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Tab>
            </Tabs>
          </div>
        </Col>

        <Col lg={4}>
          <div className="fh-card p-4 h-100">
            <h6 className="fw-bold mb-3">Activity Overview</h6>
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
