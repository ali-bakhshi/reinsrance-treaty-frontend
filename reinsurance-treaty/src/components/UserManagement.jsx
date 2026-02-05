import React, { useState, useEffect } from 'react';
import { UserPlus, Trash2, Shield, User, X } from 'lucide-react';
import { API_CONFIG } from '../config/config';


const UserManagement = ({ onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'user'
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_CONFIG.baseUrl}/admin/users`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch users');

      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createUser = async () => {
    setError('');
    setSuccess('');

    if (!newUser.email || !newUser.password || !newUser.full_name) {
      setError('All fields are required');
      return;
    }

    if (newUser.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_CONFIG.baseUrl}/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newUser)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create user');
      }

      setSuccess(`User ${newUser.email} created successfully!`);
      setNewUser({ email: '', password: '', full_name: '', role: 'user' });
      setShowCreateForm(false);
      await fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (email) => {
    if (!window.confirm(`Delete user ${email}?`)) return;

    setError('');
    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_CONFIG.baseUrl}/admin/users/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to delete user');
      }

      setSuccess(`User ${email} deleted successfully`);
      await fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        width: '90%',
        maxWidth: '800px',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{
          padding: '24px',
          borderBottom: '1px solid #E5E7EB',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>
            User Management
          </h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px'
          }}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <div style={{ padding: '24px' }}>
          {error && (
            <div style={{
              backgroundColor: '#FEE2E2',
              border: '1px solid #FCA5A5',
              color: '#991B1B',
              padding: '12px',
              borderRadius: '6px',
              marginBottom: '16px'
            }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{
              backgroundColor: '#D1FAE5',
              border: '1px solid #6EE7B7',
              color: '#065F46',
              padding: '12px',
              borderRadius: '6px',
              marginBottom: '16px'
            }}>
              {success}
            </div>
          )}

          {!showCreateForm && (
            <button
              onClick={() => setShowCreateForm(true)}
              style={{
                padding: '12px 24px',
                backgroundColor: '#3B82F6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '24px'
              }}
            >
              <UserPlus className="w-5 h-5" />
              Create New User
            </button>
          )}

          {showCreateForm && (
            <div style={{
              backgroundColor: '#F9FAFB',
              padding: '24px',
              borderRadius: '8px',
              marginBottom: '24px'
            }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
                Create New User
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <input
                  type="email"
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  style={{
                    padding: '12px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '6px'
                  }}
                />
                <input
                  type="text"
                  placeholder="Full Name"
                  value={newUser.full_name}
                  onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
                  style={{
                    padding: '12px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '6px'
                  }}
                />
                <input
                  type="password"
                  placeholder="Password (min 8 characters)"
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  style={{
                    padding: '12px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '6px'
                  }}
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                  style={{
                    padding: '12px',
                    border: '1px solid #D1D5DB',
                    borderRadius: '6px'
                  }}
                >
                  <option value="user">Standard User</option>
                  <option value="admin">Admin User</option>
                </select>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    onClick={createUser}
                    disabled={loading}
                    style={{
                      padding: '12px 24px',
                      backgroundColor: '#10B981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    {loading ? 'Creating...' : 'Create User'}
                  </button>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    style={{
                      padding: '12px 24px',
                      backgroundColor: '#6B7280',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              Users ({users.length})
            </h3>
            {loading ? (
              <p>Loading users...</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {users.map(user => (
                  <div key={user.email} style={{
                    padding: '16px',
                    backgroundColor: '#F9FAFB',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {user.role === 'admin' ? (
                        <Shield className="w-5 h-5" style={{ color: '#3B82F6' }} />
                      ) : (
                        <User className="w-5 h-5" style={{ color: '#6B7280' }} />
                      )}
                      <div>
                        <div style={{ fontWeight: '600', fontSize: '14px' }}>
                          {user.full_name || 'No name'}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6B7280' }}>
                          {user.email}
                        </div>
                        <div style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '4px' }}>
                          Role: {user.role} • Last login: {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteUser(user.email)}
                      style={{
                        padding: '8px',
                        backgroundColor: '#FEE2E2',
                        color: '#991B1B',
                        border: '1px solid #FCA5A5',
                        borderRadius: '6px',
                        cursor: 'pointer'
                      }}
                      title="Delete user"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;