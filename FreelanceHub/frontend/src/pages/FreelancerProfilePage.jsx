import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Row, Col, Form, Button, Spinner, Alert } from 'react-bootstrap';
import { Avatar, Chip, Rating } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { setUser } from '../store/authSlice';

export function FreelancerPublicProfilePage() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/users/${id}`)
      .then((res) => {
        setProfile(res.data.user);
        setReviews(res.data.reviews || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" />
      </Container>
    );
  }
  if (!profile) {
    return (
      <Container className="py-5 text-center">
        <h4>Profile not found</h4>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="fh-card p-4 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div className="d-flex gap-3 align-items-center">
            <Avatar sx={{ width: 72, height: 72, fontSize: 28, bgcolor: '#2563eb' }}>
              {profile.name?.[0]?.toUpperCase()}
            </Avatar>
            <div>
              <h3 className="fw-bold mb-1 d-flex align-items-center gap-2">
                {profile.name}
                {profile.isVerified && <VerifiedIcon color="primary" />}
              </h3>
              <div className="text-muted mb-2">{profile.title} • {profile.location}</div>
              <div className="d-flex align-items-center gap-2">
                <Rating value={profile.rating || 0} precision={0.1} size="small" readOnly />
                <span className="small text-muted">
                  {profile.rating || 0}/5 ({profile.reviewCount || 0} reviews) • {profile.completedProjects} completed projects
                </span>
              </div>
            </div>
          </div>
          <div className="text-end">
            <div className="fs-4 fw-bold text-success">${profile.hourlyRate}/hr</div>
            <Chip
              label={profile.isVerified ? 'Verified Onboarding' : 'Verification Pending'}
              color={profile.isVerified ? 'success' : 'warning'}
              size="small"
            />
          </div>
        </div>
        <p className="mt-3 mb-3">{profile.bio}</p>
        <div className="d-flex flex-wrap gap-2">
          {(profile.skills || []).map((s) => (
            <Chip key={s} label={s} size="small" color="primary" variant="outlined" />
          ))}
        </div>
      </div>

      <Row className="g-4">
        <Col lg={7}>
          <h4 className="fw-bold mb-3">Portfolio Showcase</h4>
          {profile.portfolio?.length === 0 ? (
            <div className="fh-card p-4 text-muted">No portfolio items uploaded yet.</div>
          ) : (
            <Row className="g-3">
              {profile.portfolio.map((item) => (
                <Col md={6} key={item._id}>
                  <div className="fh-card p-3 h-100">
                    {item.fileUrl && (
                      <img src={item.fileUrl} alt={item.title} className="fh-portfolio-thumb mb-3" />
                    )}
                    <Chip label={item.category} size="small" className="mb-2" />
                    <h6 className="fw-bold">{item.title}</h6>
                    <p className="small text-muted mb-2">{item.description}</p>
                    {item.fileUrl && (
                      <a href={item.fileUrl} target="_blank" rel="noreferrer" className="small fw-semibold">
                        View Full Asset →
                      </a>
                    )}
                  </div>
                </Col>
              ))}
            </Row>
          )}
        </Col>

        <Col lg={5}>
          <h4 className="fw-bold mb-3">Client Reviews & Testimonials</h4>
          {reviews.length === 0 ? (
            <div className="fh-card p-4 text-muted">No reviews yet.</div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="fh-card p-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <strong>{rev.reviewer?.company || rev.reviewer?.name}</strong>
                    <Rating value={rev.rating} size="small" readOnly />
                  </div>
                  <div className="small text-primary mb-2">{rev.project?.title}</div>
                  <p className="small text-muted mb-0">“{rev.comment}”</p>
                </div>
              ))}
            </div>
          )}
        </Col>
      </Row>
    </Container>
  );
}

export function MyProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    title: user?.title || '',
    company: user?.company || '',
    location: user?.location || '',
    hourlyRate: user?.hourlyRate || 30,
    skills: (user?.skills || []).join(', '),
    bio: user?.bio || '',
  });
  const [portForm, setPortForm] = useState({ title: '', category: 'Graphic Design', description: '' });
  const [portFile, setPortFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/users/me/profile', profileForm);
      dispatch(setUser(data.user));
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPortfolio = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('title', portForm.title);
      fd.append('category', portForm.category);
      fd.append('description', portForm.description);
      if (portFile) fd.append('file', portFile);

      const { data } = await api.post('/users/me/portfolio', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      dispatch(setUser({ ...user, portfolio: data.portfolio }));
      setPortForm({ title: '', category: 'Graphic Design', description: '' });
      setPortFile(null);
      toast.success('Portfolio sample added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add portfolio item');
    }
  };

  const handleDeletePortfolio = async (itemId) => {
    try {
      const { data } = await api.delete(`/users/me/portfolio/${itemId}`);
      dispatch(setUser({ ...user, portfolio: data.portfolio }));
      toast.info('Portfolio item removed');
    } catch {
      toast.error('Failed to remove item');
    }
  };

  const handleRequestVerification = async () => {
    try {
      await api.post('/users/me/verify-onboarding', {
        verificationNotes: 'User requested verified onboarding review',
      });
      toast.success('Verification request sent to Admin!');
    } catch {
      toast.error('Could not send request');
    }
  };

  return (
    <Container className="py-4">
      <Row className="g-4">
        <Col lg={6}>
          <div className="fh-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h4 className="fw-bold mb-0">Profile Settings</h4>
              <Chip
                label={user?.isVerified ? 'Verified Account' : `Status: ${user?.verificationStatus}`}
                color={user?.isVerified ? 'success' : 'warning'}
                size="small"
              />
            </div>

            {!user?.isVerified && user?.role !== 'admin' && (
              <Alert variant="warning" className="d-flex justify-content-between align-items-center gap-2">
                <span className="small">Complete your profile and request Admin verification.</span>
                <Button size="sm" variant="warning" onClick={handleRequestVerification}>
                  Request Verification
                </Button>
              </Alert>
            )}

            <Form onSubmit={handleSaveProfile}>
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Full Name</Form.Label>
                <Form.Control
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                />
              </Form.Group>
              <Row className="g-2 mb-3">
                <Col md={6}>
                  <Form.Label className="small fw-semibold">Headline / Title</Form.Label>
                  <Form.Control
                    value={profileForm.title}
                    onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                  />
                </Col>
                <Col md={6}>
                  <Form.Label className="small fw-semibold">Location</Form.Label>
                  <Form.Control
                    value={profileForm.location}
                    onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                  />
                </Col>
              </Row>
              {user?.role === 'client' ? (
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">Company</Form.Label>
                  <Form.Control
                    value={profileForm.company}
                    onChange={(e) => setProfileForm({ ...profileForm, company: e.target.value })}
                  />
                </Form.Group>
              ) : (
                <Row className="g-2 mb-3">
                  <Col md={4}>
                    <Form.Label className="small fw-semibold">Hourly Rate ($)</Form.Label>
                    <Form.Control
                      type="number"
                      value={profileForm.hourlyRate}
                      onChange={(e) => setProfileForm({ ...profileForm, hourlyRate: e.target.value })}
                    />
                  </Col>
                  <Col md={8}>
                    <Form.Label className="small fw-semibold">Skills (comma-separated)</Form.Label>
                    <Form.Control
                      value={profileForm.skills}
                      onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                    />
                  </Col>
                </Row>
              )}
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Bio</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </Form.Group>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </Button>
            </Form>
          </div>
        </Col>

        <Col lg={6}>
          <div className="fh-card p-4">
            <h4 className="fw-bold mb-3">Manage Portfolio Samples</h4>
            <Form onSubmit={handleAddPortfolio} className="border-bottom pb-4 mb-4">
              <Row className="g-2 mb-2">
                <Col md={7}>
                  <Form.Control
                    required
                    placeholder="Project Sample Title"
                    value={portForm.title}
                    onChange={(e) => setPortForm({ ...portForm, title: e.target.value })}
                  />
                </Col>
                <Col md={5}>
                  <Form.Select
                    value={portForm.category}
                    onChange={(e) => setPortForm({ ...portForm, category: e.target.value })}
                  >
                    <option value="Graphic Design">Graphic Design</option>
                    <option value="Web Development">Web Development</option>
                    <option value="UI/UX Design">UI/UX Design</option>
                    <option value="Mobile Development">Mobile Development</option>
                    <option value="Other">Other</option>
                  </Form.Select>
                </Col>
              </Row>
              <Form.Control
                as="textarea"
                rows={2}
                className="mb-2"
                placeholder="Brief description of what you created..."
                value={portForm.description}
                onChange={(e) => setPortForm({ ...portForm, description: e.target.value })}
              />
              <Form.Control
                type="file"
                className="mb-2"
                onChange={(e) => setPortFile(e.target.files[0])}
              />
              <Button type="submit" variant="outline-primary" size="sm">
                + Add Portfolio Item
              </Button>
            </Form>

            <div className="d-flex flex-column gap-3">
              {(user?.portfolio || []).map((item) => (
                <div key={item._id} className="border rounded p-3 d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <div className="fw-bold">{item.title}</div>
                    <small className="text-muted d-block">{item.description}</small>
                    {item.fileUrl && (
                      <a href={item.fileUrl} target="_blank" rel="noreferrer" className="small">
                        Preview Attachment
                      </a>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline-danger"
                    onClick={() => handleDeletePortfolio(item._id)}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
