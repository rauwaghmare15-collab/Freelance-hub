import { useEffect, useState, useCallback } from 'react';
import { Container, Row, Col, Table, Button, Tabs, Tab, Modal, Form, Spinner } from 'react-bootstrap';
import { Chip } from '@mui/material';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { getClientErrorLogs } from '../utils/clientLogger';

const PIE_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444'];

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [moderation, setModeration] = useState({ flaggedMessages: [], flaggedProjects: [] });
  const [loading, setLoading] = useState(true);

  const [activeDispute, setActiveDispute] = useState(null);
  const [disputeAction, setDisputeAction] = useState({ status: 'resolved_client', adminResolution: '' });

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, uRes, dRes, tRes, mRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
        api.get('/admin/disputes'),
        api.get('/admin/transactions'),
        api.get('/admin/moderation'),
      ]);
      setAnalytics(aRes.data);
      setUsers(uRes.data.users || []);
      setDisputes(dRes.data.disputes || []);
      setTransactions(tRes.data.transactions || []);
      setModeration(mRes.data || { flaggedMessages: [], flaggedProjects: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleModerateUser = async (userId, payload) => {
    try {
      await api.patch(`/admin/users/${userId}/verify`, payload);
      toast.success('User status updated');
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleResolveDispute = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/admin/disputes/${activeDispute._id}/resolve`, disputeAction);
      toast.success('Dispute updated!');
      setActiveDispute(null);
      loadAdminData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resolve dispute');
    }
  };

  const handleTransactionReview = async (txId, status) => {
    try {
      await api.patch(`/admin/transactions/${txId}/review`, {
        status,
        adminNotes: `Reviewed by admin (${status})`,
      });
      toast.success('Transaction reviewed');
      loadAdminData();
    } catch {
      toast.error('Failed to review transaction');
    }
  };

  const handleClearFlag = async (msgId) => {
    await api.patch(`/admin/moderation/message/${msgId}/clear`);
    toast.info('Moderation flag cleared');
    loadAdminData();
  };

  if (loading || !analytics) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  const { stats, charts, recentErrors } = analytics;
  const clientLogs = getClientErrorLogs();

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Admin Governance & Analytics Console</h2>
        <p className="text-muted mb-0">
          User verification, dispute arbitration, escrow audits, content moderation, and system monitoring.
        </p>
      </div>

      {/* KPI Cards */}
      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">Total Platform Users</div>
            <div className="fs-2 fw-bold text-primary">{stats.totalUsers}</div>
            <small className="text-warning">{stats.pendingVerifications} pending verification</small>
          </div>
        </Col>
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">Total Projects</div>
            <div className="fs-2 fw-bold text-dark">{stats.totalProjects}</div>
            <small className="text-success">{stats.completedProjects} completed • {stats.openProjects} open</small>
          </div>
        </Col>
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">Total Escrow Volume</div>
            <div className="fs-2 fw-bold text-success">${stats.totalVolume.toLocaleString()}</div>
            <small className="text-muted">${stats.totalPlatformFees} platform fees earned</small>
          </div>
        </Col>
        <Col sm={6} lg={3}>
          <div className="fh-stat-card">
            <div className="small text-muted">Open Disputes & Flags</div>
            <div className="fs-2 fw-bold text-danger">{stats.openDisputes + stats.flaggedMessages}</div>
            <small className="text-muted">{stats.openDisputes} disputes • {stats.flaggedMessages} flagged msgs</small>
          </div>
        </Col>
      </Row>

      <div className="fh-card p-4">
        <Tabs defaultActiveKey="analytics" className="mb-4">
          {/* Analytics Charts */}
          <Tab eventKey="analytics" title="Platform Analytics">
            <Row className="g-4">
              <Col lg={6}>
                <h6 className="fw-bold mb-3">Projects by Category</h6>
                <div style={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={charts.projectsByCategory}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <RechartsTooltip />
                      <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Col>
              <Col lg={6}>
                <h6 className="fw-bold mb-3">Project Lifecycle Distribution</h6>
                <div style={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={charts.projectStatusBreakdown}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={95}
                        label
                      >
                        {charts.projectStatusBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Col>
              <Col lg={12}>
                <h6 className="fw-bold mb-3">Transaction Volume & Platform Revenue Timeline</h6>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <AreaChart data={charts.revenueTimeline}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Area type="monotone" dataKey="volume" stroke="#2563eb" fill="#93c5fd" name="Gross Volume ($)" />
                      <Area type="monotone" dataKey="fees" stroke="#10b981" fill="#6ee7b7" name="Platform Fees ($)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Col>
            </Row>
          </Tab>

          {/* User Verification & Moderation */}
          <Tab eventKey="users" title={`User Verification (${users.length})`}>
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Verification</th>
                  <th>Account State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="fw-semibold">{u.name}</div>
                      <small className="text-muted">{u.email}</small>
                    </td>
                    <td><Chip label={u.role.toUpperCase()} size="small" /></td>
                    <td>
                      <Chip
                        label={u.verificationStatus.toUpperCase()}
                        size="small"
                        color={u.verificationStatus === 'verified' ? 'success' : u.verificationStatus === 'pending' ? 'warning' : 'error'}
                      />
                    </td>
                    <td>
                      <Chip
                        label={u.isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                        size="small"
                        color={u.isSuspended ? 'error' : 'default'}
                      />
                    </td>
                    <td>
                      <div className="d-flex gap-2 flex-wrap">
                        {u.verificationStatus !== 'verified' && (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => handleModerateUser(u._id, { verificationStatus: 'verified' })}
                          >
                            Verify
                          </Button>
                        )}
                        {u.verificationStatus !== 'rejected' && (
                          <Button
                            size="sm"
                            variant="outline-warning"
                            onClick={() => handleModerateUser(u._id, { verificationStatus: 'rejected' })}
                          >
                            Reject
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={u.isSuspended ? 'outline-success' : 'outline-danger'}
                          onClick={() => handleModerateUser(u._id, { isSuspended: !u.isSuspended })}
                        >
                          {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>

          {/* Dispute Handling */}
          <Tab eventKey="disputes" title={`Disputes (${disputes.length})`}>
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Project</th>
                  <th>Raised By</th>
                  <th>Against</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((d) => (
                  <tr key={d._id}>
                    <td className="fw-semibold">{d.project?.title}</td>
                    <td>{d.raisedBy?.name}</td>
                    <td>{d.againstUser?.name}</td>
                    <td>
                      <div>{d.reason}</div>
                      <small className="text-muted">{d.description}</small>
                    </td>
                    <td>
                      <Chip
                        label={d.status.replace('_', ' ').toUpperCase()}
                        size="small"
                        color={d.status === 'open' ? 'error' : 'success'}
                      />
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setActiveDispute(d);
                          setDisputeAction({ status: 'resolved_client', adminResolution: d.adminResolution || '' });
                        }}
                      >
                        Resolve
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>

          {/* Payment & Transaction Review */}
          <Tab eventKey="transactions" title={`Payments & Escrow (${transactions.length})`}>
            <Table responsive hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Ref ID</th>
                  <th>Project</th>
                  <th>Client → Freelancer</th>
                  <th>Amount / Fee</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td><small className="font-monospace">{tx.referenceId}</small></td>
                    <td>{tx.project?.title}</td>
                    <td>
                      <small>{tx.client?.name} → {tx.freelancer?.name}</small>
                    </td>
                    <td>
                      <strong>${tx.amount}</strong> <small className="text-muted">(fee ${tx.platformFee})</small>
                    </td>
                    <td>
                      <Chip
                        label={tx.status.toUpperCase()}
                        size="small"
                        color={tx.status === 'completed' ? 'success' : tx.status === 'held' ? 'warning' : 'error'}
                      />
                    </td>
                    <td>
                      <div className="d-flex gap-1">
                        {tx.status !== 'completed' && (
                          <Button
                            size="sm"
                            variant="outline-success"
                            onClick={() => handleTransactionReview(tx._id, 'completed')}
                          >
                            Approve Release
                          </Button>
                        )}
                        {tx.status !== 'flagged' && (
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => handleTransactionReview(tx._id, 'flagged')}
                          >
                            Flag
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Tab>

          {/* Moderation & Monitoring Logs */}
          <Tab eventKey="monitoring" title="Moderation & Error Logs">
            <h6 className="fw-bold mb-2">Flagged Chat Messages ({moderation.flaggedMessages?.length || 0})</h6>
            {moderation.flaggedMessages?.length === 0 ? (
              <p className="text-muted small mb-4">No flagged communications right now.</p>
            ) : (
              <Table responsive size="sm" className="mb-4">
                <thead>
                  <tr>
                    <th>Sender</th>
                    <th>Content</th>
                    <th>Reason</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {moderation.flaggedMessages.map((m) => (
                    <tr key={m._id}>
                      <td>{m.sender?.name}</td>
                      <td>{m.content}</td>
                      <td><Chip label={m.moderationReason} size="small" color="warning" /></td>
                      <td>
                        <Button size="sm" variant="outline-secondary" onClick={() => handleClearFlag(m._id)}>
                          Clear Flag
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}

            <Row className="g-3">
              <Col md={6}>
                <h6 className="fw-bold mb-2">Recent Server Error Logs</h6>
                {recentErrors?.length === 0 ? (
                  <p className="text-muted small">No recent server errors logged.</p>
                ) : (
                  <div className="border rounded p-2 bg-light small" style={{ maxHeight: 220, overflowY: 'auto' }}>
                    {recentErrors.map((e, i) => (
                      <div key={i} className="border-bottom py-1">
                        <strong>{e.timestamp}</strong>: {e.message}
                      </div>
                    ))}
                  </div>
                )}
              </Col>
              <Col md={6}>
                <h6 className="fw-bold mb-2">Recent Client Error Logs</h6>
                {clientLogs.length === 0 ? (
                  <p className="text-muted small">No client errors recorded in this browser.</p>
                ) : (
                  <div className="border rounded p-2 bg-light small" style={{ maxHeight: 220, overflowY: 'auto' }}>
                    {clientLogs.map((e, i) => (
                      <div key={i} className="border-bottom py-1">
                        <strong>[{e.context}]</strong> {e.message}
                      </div>
                    ))}
                  </div>
                )}
              </Col>
            </Row>
          </Tab>
        </Tabs>
      </div>

      {/* Resolve Dispute Modal */}
      <Modal show={Boolean(activeDispute)} onHide={() => setActiveDispute(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="h5 fw-bold">Arbitrate Dispute</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleResolveDispute}>
          <Modal.Body>
            <p className="small text-muted mb-3">
              <strong>Project:</strong> {activeDispute?.project?.title} <br />
              <strong>Issue:</strong> {activeDispute?.description}
            </p>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Resolution Decision</Form.Label>
              <Form.Select
                value={disputeAction.status}
                onChange={(e) => setDisputeAction({ ...disputeAction, status: e.target.value })}
              >
                <option value="resolved_client">Resolve for Client (Refund Escrow)</option>
                <option value="resolved_freelancer">Resolve for Freelancer (Release Escrow)</option>
                <option value="under_review">Mark Under Review</option>
                <option value="dismissed">Dismiss & Resume Project</option>
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label className="small fw-semibold">Admin Resolution Notes</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                required
                value={disputeAction.adminResolution}
                onChange={(e) => setDisputeAction({ ...disputeAction, adminResolution: e.target.value })}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setActiveDispute(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Apply Resolution</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
