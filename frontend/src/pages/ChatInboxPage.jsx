import { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Container, Row, Col, Form, Button, ListGroup, Spinner } from 'react-bootstrap';
import { Avatar, Chip } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import FlagIcon from '@mui/icons-material/Flag';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { getSocket } from '../utils/socket';

export default function ChatInboxPage() {
  const { user } = useSelector((state) => state.auth);
  const [searchParams] = useSearchParams();

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [typingUser, setTypingUser] = useState(false);

  const bottomRef = useRef(null);

  const loadChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const { data } = await api.get('/chats');
      const list = data.chats || [];
      setChats(list);
      const paramChatId = searchParams.get('chatId');
      if (paramChatId) {
        const matched = list.find((c) => c._id === paramChatId);
        if (matched) setActiveChat(matched);
      } else if (list.length > 0 && !activeChat) {
        setActiveChat(list[0]);
      }
    } finally {
      setLoadingChats(false);
    }
  }, [searchParams]); // eslint-disable-line

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const loadMessages = useCallback(async (chatId, pageNum = 1, appendOlder = false) => {
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/chats/${chatId}/messages`, {
        params: { page: pageNum, limit: 20 },
      });
      setMessages((prev) => (appendOlder ? [...data.messages, ...prev] : data.messages));
      setHasMore(data.pagination?.hasMore || false);
      setPage(pageNum);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!activeChat?._id) return;
    loadMessages(activeChat._id, 1, false);

    const socket = getSocket();
    if (socket) {
      socket.emit('chat:join', activeChat._id);

      const handleNewMessage = (msg) => {
        if (msg.chat === activeChat._id) {
          setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
        }
      };

      const handleTyping = ({ chatId, userId, isTyping }) => {
        if (chatId === activeChat._id && userId !== user?._id) {
          setTypingUser(isTyping);
        }
      };

      socket.on('chat:message', handleNewMessage);
      socket.on('chat:typing', handleTyping);

      return () => {
        socket.emit('chat:leave', activeChat._id);
        socket.off('chat:message', handleNewMessage);
        socket.off('chat:typing', handleTyping);
      };
    }
  }, [activeChat?._id, loadMessages, user?._id]);

  useEffect(() => {
    if (page === 1) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [messages.length, page]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeChat || (!text.trim() && attachments.length === 0)) return;

    try {
      const fd = new FormData();
      fd.append('content', text);
      Array.from(attachments).forEach((f) => fd.append('attachments', f));

      const { data } = await api.post(`/chats/${activeChat._id}/messages`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessages((prev) =>
        prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]
      );
      setText('');
      setAttachments([]);
      const socket = getSocket();
      if (socket) socket.emit('chat:typing', { chatId: activeChat._id, isTyping: false });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    }
  };

  const getOtherParticipant = (chat) =>
    chat?.participants?.find((p) => p._id !== user?._id) || chat?.participants?.[0];

  return (
    <Container className="py-4">
      <div className="fh-card overflow-hidden fh-chat-container">
        <Row className="g-0 h-100">
          {/* Left: Conversation List */}
          <Col md={4} className="border-end h-100 d-flex flex-column bg-light">
            <div className="p-3 border-bottom bg-white">
              <h5 className="fw-bold mb-0">Real-Time Chat Inbox</h5>
              <small className="text-muted">{chats.length} active project threads</small>
            </div>
            <div className="flex-grow-1 overflow-auto">
              {loadingChats ? (
                <div className="text-center p-4">
                  <Spinner animation="border" size="sm" />
                </div>
              ) : chats.length === 0 ? (
                <div className="p-4 text-center text-muted small">
                  No active chats yet. Open a project to start chatting with a client or freelancer!
                </div>
              ) : (
                <ListGroup variant="flush">
                  {chats.map((c) => {
                    const other = getOtherParticipant(c);
                    const isSelected = activeChat?._id === c._id;
                    return (
                      <ListGroup.Item
                        key={c._id}
                        action
                        active={isSelected}
                        onClick={() => setActiveChat(c)}
                        className="py-3 border-bottom"
                      >
                        <div className="d-flex align-items-center gap-2">
                          <Avatar sx={{ width: 38, height: 38, bgcolor: isSelected ? '#1e3a8a' : '#2563eb' }}>
                            {other?.name?.[0]?.toUpperCase() || 'U'}
                          </Avatar>
                          <div className="flex-grow-1 overflow-hidden">
                            <div className="fw-bold text-truncate">{other?.name}</div>
                            <div className={`small text-truncate ${isSelected ? 'text-white-50' : 'text-primary'}`}>
                              {c.project?.title}
                            </div>
                            <div className={`small text-truncate ${isSelected ? 'text-white-50' : 'text-muted'}`}>
                              {c.lastMessage}
                            </div>
                          </div>
                        </div>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
              )}
            </div>
          </Col>

          {/* Right: Active Chat Thread */}
          <Col md={8} className="h-100 d-flex flex-column bg-white">
            {!activeChat ? (
              <div className="m-auto text-muted">Select a conversation to start collaborating.</div>
            ) : (
              <>
                <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-bold">{getOtherParticipant(activeChat)?.name}</div>
                    <small className="text-muted">Project: {activeChat.project?.title}</small>
                  </div>
                  {typingUser && <Chip label="Typing..." size="small" color="info" />}
                </div>

                <div className="flex-grow-1 overflow-auto p-3 d-flex flex-column gap-2">
                  {hasMore && (
                    <div className="text-center mb-2">
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        disabled={loadingMessages}
                        onClick={() => loadMessages(activeChat._id, page + 1, true)}
                      >
                        Load Older Messages
                      </Button>
                    </div>
                  )}

                  {messages.map((m) => {
                    const isMine = m.sender?._id === user?._id || m.sender === user?._id;
                    return (
                      <div
                        key={m._id}
                        className={`d-flex flex-column ${isMine ? 'align-items-end' : 'align-items-start'}`}
                      >
                        <div
                          className={`p-3 ${isMine ? 'fh-chat-bubble-mine' : 'fh-chat-bubble-other'}`}
                          style={{ maxWidth: '75%' }}
                        >
                          <div className="small fw-semibold mb-1 opacity-75">
                            {m.sender?.name || 'User'}
                            {m.isFlagged && (
                              <span className="ms-2 badge bg-warning text-dark">
                                <FlagIcon sx={{ fontSize: 12 }} /> Moderated
                              </span>
                            )}
                          </div>
                          <div>{m.content}</div>
                          {m.attachments?.length > 0 && (
                            <div className="mt-2 d-flex flex-wrap gap-1">
                              {m.attachments.map((att, idx) => (
                                <a
                                  key={idx}
                                  href={att.path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`btn btn-sm ${isMine ? 'btn-light' : 'btn-outline-secondary'}`}
                                >
                                  <AttachFileIcon sx={{ fontSize: 14 }} /> {att.originalName}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                        <small className="text-muted mt-1" style={{ fontSize: 11 }}>
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </small>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                <Form onSubmit={handleSend} className="p-3 border-top bg-light">
                  <div className="d-flex gap-2 align-items-center">
                    <Form.Control
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        const socket = getSocket();
                        if (socket) {
                          socket.emit('chat:typing', {
                            chatId: activeChat._id,
                            isTyping: e.target.value.length > 0,
                          });
                        }
                      }}
                      placeholder="Write a message..."
                    />
                    <Form.Control
                      type="file"
                      multiple
                      style={{ maxWidth: 210 }}
                      onChange={(e) => setAttachments(e.target.files)}
                    />
                    <Button type="submit" variant="primary">
                      <SendIcon fontSize="small" />
                    </Button>
                  </div>
                </Form>
              </>
            )}
          </Col>
        </Row>
      </div>
    </Container>
  );
}
