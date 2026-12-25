import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Container, Row, Col, Form, Button, Badge, Modal, Spinner, Alert } from 'react-bootstrap';
import { Chip, Rating, Avatar, Divider } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ChatIcon from '@mui/icons-material/Chat';
import GavelIcon from '@mui/icons-material/Gavel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { toast } from 'react-toastify';
import api, { invalidateApiCache } from '../utils/api';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [project, setProject] = useState(null);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);

  // Freelancer Bid Form
  const [bidForm, setBidForm] = useState({ amount: '', deliveryDuration: '7 days', coverLetter: '' });
  const [selectedPortfolioIds, setSelectedPortfolioIds] = useState([]);
  const [submittingBid, setSubmittingBid] = useState(false);

  // Freelancer Work Submission
  const [deliverableNote, setDeliverableNote] = useState('');
  const [deliverableFiles, setDeliverableFiles] = useState([]);
  const [submittingWork, setSubmittingWork] = useState(false);

  // Client Review Submission
  const [reviewFeedback, setReviewFeedback] = useState('');

  // Rating & Review Form
  const [ratingForm, setRatingForm] = useState({ rating: 5, comment: '' });

  // Dispute Modal
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeForm, setDisputeForm] = useState({ reason: 'Scope Mismatch', description: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: projRes } = await api.get(`/projects/${id}`);
      setProject(projRes.project);
      setBidForm((prev) => ({
        ...prev,
        amount: prev.amount || projRes.project.budgetMin,
      }));

      if (user) {
        try {
          const { data: bidRes } = await api.get(`/bids/project/${id}`);
          setBids(bidRes.bids || []);
        } catch {
          setBids([]);
        }
      }
    } catch {
      toast.error('Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  if (!project) {
    return (
      <Container className="py-5 text-center">
        <h4>Project not found</h4>
      </Container>
    );
  }

  const isClientOwner = user && project.client?._id === user._id;
  const isSelectedFreelancer = user && project.selectedFreelancer?._id === user._id;
  const myExistingBid = user ? bids.find((b) => b.freelancer?._id === user._id) : null;

  const togglePortfolioAttach = (itemId) => {
    setSelectedPortfolioIds((prev) =>
      prev.includes(itemId) ? prev.filter((x) => x !== itemId) : [...prev, itemId]
    );
  };

  const handleSubmitBid = async (e) => {
    e.preventDefault();
    setSubmittingBid(true);
    try {
      const attachedPortfolioItems = (user.portfolio || []).filter((p) =>
        selectedPortfolioIds.includes(p._id)
      );
      await api.post(`/bids/project/${id}`, {
        ...bidForm,
        attachedPortfolioItems,
      });
      toast.success('Proposal submitted successfully!');
      invalidateApiCache('/projects');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit proposal');
    } finally {
      setSubmittingBid(false);
    }
  };

  const handleBidStatus = async (bidId, status) => {
    try {
      await api.patch(`/bids/${bidId}/status`, { status });
      toast.success(`Proposal marked as ${status}!`);
      invalidateApiCache('/projects');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update proposal status');
    }
  };

  const handleStartChat = async (recipientId) => {
    try {
      const { data } = await api.post('/chats/initiate', {
        projectId: project._id,
        recipientId,
      });
      navigate(`/chat?chatId=${data.chat._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start chat');
    }
  };

  const handleWorkSubmit = async (e) => {
    e.preventDefault();
    setSubmittingWork(true);
    try {
      const fd = new FormData();
      fd.append('message', deliverableNote);
      Array.from(deliverableFiles).forEach((f) => fd.append('files', f));

      await api.post(`/projects/${id}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Work deliverables uploaded and sent to client for review!');
      setDeliverableNote('');
      setDeliverableFiles([]);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmittingWork(false);
    }
  };

  const handleReviewSubmission = async (action) => {
    try {
      await api.post(`/projects/${id}/review-submission`, {
        action,
        feedback: reviewFeedback,
      });
      toast.success(
        action === 'approve'
          ? 'Work approved and escrow payment released!'
          : 'Revision requested from freelancer.'
      );
      setReviewFeedback('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review update failed');
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        projectId: project._id,
        rating: ratingForm.rating,
        comment: ratingForm.comment,
      });
      toast.success('Thank you! Your review has been published.');
      setRatingForm({ rating: 5, comment: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    }
  };

  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    try {
      await api.post('/disputes', {
        projectId: project._id,
        ...disputeForm,
      });
      toast.warning('Dispute opened. An administrator will review this project.');
      setShowDisputeModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to raise dispute');
    }
  };

  return (
    <Container className="py-4">
      <Row className="g-4">
        <Col lg={8}>
          <div className="fh-card p-4 mb-4">
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
              <div className="d-flex gap-2 align-items-center flex-wrap">
                <Chip label={project.category} color="primary" size="small" />
                <Chip
                  label={project.status.replace('_', ' ').toUpperCase()}
                  color={
                    project.status === 'completed'
                      ? 'success'
                      : project.status === 'disputed'
                      ? 'error'
                      : project.status === 'open'
                      ? 'info'
                      : 'warning'
                  }
                  size="small"
                />
              </div>
              <div className="text-end">
                <div className="fs-4 fw-bold text-success">
                  {project.agreedAmount > 0
                    ? `$${project.agreedAmount} Agreed`
                    : `$${project.budgetMin} – $${project.budgetMax}`}
                </div>
                <small className="text-muted">Duration: {project.duration}</small>
              </div>
            </div>

            <h2 className="fw-bold mb-3">{project.title}</h2>
            <p className="text-secondary" style={{ whiteSpace: 'pre-line' }}>
              {project.description}
            </p>

            <div className="d-flex flex-wrap gap-2 mt-3 mb-3">
              {(project.skillsRequired || []).map((s) => (
                <Chip key={s} label={s} size="small" variant="outlined" />
              ))}
            </div>

            {project.referenceFiles?.length > 0 && (
              <div className="mt-4 pt-3 border-top">
                <h6 className="fw-bold mb-2">Client Reference Materials</h6>
                <div className="d-flex flex-wrap gap-2">
                  {project.referenceFiles.map((file, idx) => (
                    <a
                      key={idx}
                      href={file.path}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                    >
                      <AttachFileIcon fontSize="small" /> {file.originalName}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Freelancer Bid Submission Form */}
          {user?.role === 'freelancer' && project.status === 'open' && !myExistingBid && (
            <div className="fh-card p-4 mb-4">
              <h5 className="fw-bold mb-3">Submit Your Proposal</h5>
              <Form onSubmit={handleSubmitBid}>
                <Row className="g-3 mb-3">
                  <Col md={6}>
                    <Form.Label className="small fw-semibold">Proposed Bid Amount ($) *</Form.Label>
                    <Form.Control
                      type="number"
                      min={1}
                      required
                      value={bidForm.amount}
                      onChange={(e) => setBidForm({ ...bidForm, amount: e.target.value })}
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label className="small fw-semibold">Delivery Duration *</Form.Label>
                    <Form.Control
                      required
                      value={bidForm.deliveryDuration}
                      onChange={(e) => setBidForm({ ...bidForm, deliveryDuration: e.target.value })}
                      placeholder="e.g. 7 days"
                    />
                  </Col>
                </Row>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">Custom Proposal & Approach *</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    required
                    value={bidForm.coverLetter}
                    onChange={(e) => setBidForm({ ...bidForm, coverLetter: e.target.value })}
                    placeholder="Highlight relevant experience, how you'll tackle this project, and why you're the best fit..."
                  />
                </Form.Group>

                {user.portfolio?.length > 0 && (
                  <div className="mb-3">
                    <Form.Label className="small fw-semibold">Attach Samples from Your Portfolio</Form.Label>
                    <div className="d-flex flex-wrap gap-2">
                      {user.portfolio.map((item) => (
                        <Form.Check
                          key={item._id}
                          type="checkbox"
                          id={`port-${item._id}`}
                          label={item.title}
                          checked={selectedPortfolioIds.includes(item._id)}
                          onChange={() => togglePortfolioAttach(item._id)}
                          className="border rounded px-3 py-1 bg-light"
                        />
                      ))}
                    </div>
                  </div>
                )}

                <Button type="submit" variant="primary" disabled={submittingBid} className="px-4 fw-semibold">
                  {submittingBid ? 'Submitting...' : 'Submit Proposal'}
                </Button>
              </Form>
            </div>
          )}

          {myExistingBid && (
            <Alert variant="info" className="mb-4">
              <strong>Your Proposal (${myExistingBid.amount} • {myExistingBid.deliveryDuration}):</strong>{' '}
              Status is <Badge bg="primary">{myExistingBid.status.toUpperCase()}</Badge>
            </Alert>
          )}

          {/* Client Bid Management */}
          {isClientOwner && (
            <div className="fh-card p-4 mb-4">
              <h5 className="fw-bold mb-3">Submitted Proposals ({bids.length})</h5>
              {bids.length === 0 ? (
                <p className="text-muted mb-0">No bids received yet. Freelancers are reviewing your brief.</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {bids.map((bid) => (
                    <div key={bid._id} className="border rounded-3 p-3">
                      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <Avatar sx={{ bgcolor: '#2563eb' }}>
                            {bid.freelancer?.name?.[0]?.toUpperCase()}
                          </Avatar>
                          <div>
                            <Link
                              to={`/freelancers/${bid.freelancer?._id}`}
                              className="fw-bold text-decoration-none text-dark"
                            >
                              {bid.freelancer?.name}
                            </Link>{' '}
                            {bid.freelancer?.isVerified && <VerifiedIcon color="primary" sx={{ fontSize: 16 }} />}
                            <div className="small text-muted">{bid.freelancer?.title}</div>
                          </div>
                        </div>
                        <div className="text-end">
                          <div className="fw-bold text-success fs-5">${bid.amount}</div>
                          <small className="text-muted">{bid.deliveryDuration}</small>
                        </div>
                      </div>

                      <p className="small mb-2">{bid.coverLetter}</p>

                      {bid.attachedPortfolioItems?.length > 0 && (
                        <div className="mb-2 d-flex flex-wrap gap-2">
                          {bid.attachedPortfolioItems.map((sample, i) => (
                            <a
                              key={i}
                              href={sample.fileUrl || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="badge bg-light text-dark border text-decoration-none p-2"
                            >
                              Sample: {sample.title}
                            </a>
                          ))}
                        </div>
                      )}

                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pt-2 border-top">
                        <Chip
                          label={bid.status.toUpperCase()}
                          size="small"
                          color={
                            bid.status === 'accepted'
                              ? 'success'
                              : bid.status === 'shortlisted'
                              ? 'warning'
                              : bid.status === 'rejected'
                              ? 'error'
                              : 'default'
                          }
                        />
                        <div className="d-flex gap-2 flex-wrap">
                          <Button
                            size="sm"
                            variant="outline-secondary"
                            onClick={() => handleStartChat(bid.freelancer?._id)}
                          >
                            <ChatIcon sx={{ fontSize: 15 }} className="me-1" /> Chat
                          </Button>
                          {project.status === 'open' && bid.status !== 'rejected' && (
                            <>
                              {bid.status !== 'shortlisted' && (
                                <Button
                                  size="sm"
                                  variant="outline-warning"
                                  onClick={() => handleBidStatus(bid._id, 'shortlisted')}
                                >
                                  Shortlist
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleBidStatus(bid._id, 'accepted')}
                              >
                                Accept & Fund Escrow
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleBidStatus(bid._id, 'rejected')}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Work Submissions & Client Review */}
          {(isClientOwner || isSelectedFreelancer || user?.role === 'admin') && (
            <div className="fh-card p-4 mb-4">
              <h5 className="fw-bold mb-3">Work Deliverables & Review</h5>

              {project.submissions?.length > 0 ? (
                <div className="d-flex flex-column gap-3 mb-4">
                  {project.submissions.map((sub, idx) => (
                    <div key={sub._id || idx} className="border rounded-3 p-3 bg-light">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <strong>Submission #{idx + 1}</strong>
                        <Chip
                          label={sub.status.replace('_', ' ').toUpperCase()}
                          size="small"
                          color={
                            sub.status === 'approved'
                              ? 'success'
                              : sub.status === 'revision_requested'
                              ? 'warning'
                              : 'primary'
                          }
                        />
                      </div>
                      <p className="small mb-2">{sub.message}</p>
                      <div className="d-flex flex-wrap gap-2 mb-2">
                        {sub.files?.map((f, i) => (
                          <a
                            key={i}
                            href={f.path}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-sm btn-white border bg-white"
                          >
                            <AttachFileIcon fontSize="small" /> {f.originalName}
                          </a>
                        ))}
                      </div>
                      {sub.clientFeedback && (
                        <div className="small text-muted border-top pt-2 mt-2">
                          <strong>Client Feedback:</strong> {sub.clientFeedback}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted small">No deliverables uploaded yet.</p>
              )}

              {/* Freelancer Upload Deliverables */}
              {isSelectedFreelancer &&
                ['in_progress', 'revision_requested', 'submitted'].includes(project.status) && (
                  <Form onSubmit={handleWorkSubmit} className="border-top pt-3">
                    <h6 className="fw-bold mb-2">Upload Completed Project Files</h6>
                    <Form.Group className="mb-2">
                      <Form.Control
                        as="textarea"
                        rows={3}
                        required
                        value={deliverableNote}
                        onChange={(e) => setDeliverableNote(e.target.value)}
                        placeholder="Describe your submitted deliverables, notes, or revision updates..."
                      />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Control
                        type="file"
                        multiple
                        onChange={(e) => setDeliverableFiles(e.target.files)}
                      />
                    </Form.Group>
                    <Button type="submit" variant="primary" disabled={submittingWork}>
                      {submittingWork ? 'Uploading...' : 'Submit Work for Client Review'}
                    </Button>
                  </Form>
                )}

              {/* Client Approve / Request Revision */}
              {isClientOwner && project.status === 'submitted' && (
                <div className="border-top pt-3">
                  <h6 className="fw-bold mb-2">Review Latest Submission</h6>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    className="mb-3"
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    placeholder="Provide approval praise or specific revision instructions..."
                  />
                  <div className="d-flex gap-2">
                    <Button variant="success" onClick={() => handleReviewSubmission('approve')}>
                      <CheckCircleIcon fontSize="small" className="me-1" /> Approve & Release Escrow Payment
                    </Button>
                    <Button
                      variant="outline-warning"
                      onClick={() => handleReviewSubmission('request_revision')}
                    >
                      Request Revisions
                    </Button>
                  </div>
                </div>
              )}

              {/* Leave Review after Completion */}
              {project.status === 'completed' && (isClientOwner || isSelectedFreelancer) && (
                <Form onSubmit={handleSubmitRating} className="border-top pt-3 mt-3">
                  <h6 className="fw-bold mb-2">Rate & Review Collaborator</h6>
                  <div className="mb-2 d-flex align-items-center gap-2">
                    <span className="small">Rating:</span>
                    <Rating
                      value={ratingForm.rating}
                      onChange={(_, val) => setRatingForm({ ...ratingForm, rating: val || 5 })}
                    />
                  </div>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    required
                    className="mb-2"
                    value={ratingForm.comment}
                    onChange={(e) => setRatingForm({ ...ratingForm, comment: e.target.value })}
                    placeholder="Share a testimonial about working together..."
                  />
                  <Button type="submit" variant="outline-primary" size="sm">
                    Publish Review
                  </Button>
                </Form>
              )}
            </div>
          )}
        </Col>

        {/* Right Sidebar */}
        <Col lg={4}>
          <div className="fh-card p-4 mb-4">
            <h6 className="fw-bold text-uppercase text-muted small mb-3">Client Details</h6>
            <div className="d-flex align-items-center gap-3 mb-3">
              <Avatar sx={{ width: 48, height: 48, bgcolor: '#1e3a8a' }}>
                {project.client?.name?.[0]?.toUpperCase()}
              </Avatar>
              <div>
                <div className="fw-bold">
                  {project.client?.company || project.client?.name}{' '}
                  {project.client?.isVerified && <VerifiedIcon color="primary" sx={{ fontSize: 16 }} />}
                </div>
                <div className="small text-muted">{project.client?.location || 'Remote'}</div>
                <div className="d-flex align-items-center gap-1 mt-1">
                  <Rating value={project.client?.rating || 4.8} size="small" precision={0.1} readOnly />
                  <small className="text-muted">({project.client?.reviewCount || 0})</small>
                </div>
              </div>
            </div>
            {project.client?.bio && <p className="small text-muted mb-3">{project.client.bio}</p>}

            {user && !isClientOwner && (
              <Button
                variant="outline-primary"
                className="w-100 mb-2"
                onClick={() => handleStartChat(project.client._id)}
              >
                <ChatIcon fontSize="small" className="me-1" /> Message Client
              </Button>
            )}
          </div>

          {project.selectedFreelancer && (
            <div className="fh-card p-4 mb-4">
              <h6 className="fw-bold text-uppercase text-muted small mb-3">Assigned Freelancer</h6>
              <div className="d-flex align-items-center gap-3 mb-3">
                <Avatar sx={{ width: 48, height: 48, bgcolor: '#10b981' }}>
                  {project.selectedFreelancer.name?.[0]?.toUpperCase()}
                </Avatar>
                <div>
                  <Link
                    to={`/freelancers/${project.selectedFreelancer._id}`}
                    className="fw-bold text-decoration-none text-dark"
                  >
                    {project.selectedFreelancer.name}
                  </Link>
                  <div className="small text-muted">{project.selectedFreelancer.title}</div>
                </div>
              </div>
              {isClientOwner && (
                <Button
                  variant="outline-primary"
                  size="sm"
                  className="w-100"
                  onClick={() => handleStartChat(project.selectedFreelancer._id)}
                >
                  <ChatIcon fontSize="small" className="me-1" /> Open Project Chat
                </Button>
              )}
            </div>
          )}

          {(isClientOwner || isSelectedFreelancer) &&
            ['in_progress', 'submitted', 'revision_requested'].includes(project.status) && (
              <div className="fh-card p-4">
                <h6 className="fw-bold text-danger mb-2">Need Mediation?</h6>
                <p className="small text-muted mb-3">
                  If there is a scope or delivery disagreement, open a formal dispute for Admin review.
                </p>
                <Button
                  variant="outline-danger"
                  size="sm"
                  className="w-100"
                  onClick={() => setShowDisputeModal(true)}
                >
                  <GavelIcon fontSize="small" className="me-1" /> Raise Dispute
                </Button>
              </div>
            )}
        </Col>
      </Row>

      <Modal show={showDisputeModal} onHide={() => setShowDisputeModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="h5 fw-bold">Raise Project Dispute</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleRaiseDispute}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Dispute Reason</Form.Label>
              <Form.Select
                value={disputeForm.reason}
                onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })}
              >
                <option value="Scope Mismatch">Scope Mismatch</option>
                <option value="Missed Deadline">Missed Deadline</option>
                <option value="Quality Issue">Quality Issue</option>
                <option value="Payment Issue">Payment Issue</option>
                <option value="Communication Issue">Communication Issue</option>
                <option value="Other">Other</option>
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label className="small fw-semibold">Explanation</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                required
                value={disputeForm.description}
                onChange={(e) => setDisputeForm({ ...disputeForm, description: e.target.value })}
                placeholder="Describe the issue clearly for admin arbitration..."
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowDisputeModal(false)}>Cancel</Button>
            <Button type="submit" variant="danger">Submit Dispute</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
