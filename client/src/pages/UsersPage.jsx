import { useCallback, useEffect, useState } from 'react';
import { Shield, Users } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDateTime } from '../utils/format.js';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/users');
      setUsers(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function updateUser(id, payload) {
    try {
      await api.patch(`/users/${id}`, payload);
      showToast('User permissions updated.', 'success');
      loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>Users & Role-Based Access</h2>
          <p className="page-subtitle">
            Manage team accounts, roles (<code className="mono">admin</code> / <code className="mono">staff</code>), and access status.
          </p>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="card">
        {loading ? (
          <div className="loading-center">
            <div className="spinner" />
            <span>Loading team accounts...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon"><Users size={22} /></span>
            <h3>No users found</h3>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => {
                  const isSelf = account._id === currentUser?._id;
                  return (
                    <tr key={account._id}>
                      <td style={{ fontWeight: 600 }}>
                        {account.name}{' '}
                        {isSelf ? <span className="badge badge-accent" style={{ marginLeft: 4 }}>You</span> : null}
                      </td>
                      <td>{account.email}</td>
                      <td>
                        <select
                          className="select"
                          style={{ width: 'auto', height: 30, fontSize: 12.5 }}
                          value={account.role}
                          disabled={isSelf}
                          onChange={(e) => updateUser(account._id, { role: e.target.value })}
                        >
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${account.isActive ? 'badge-success' : 'badge-neutral'}`}>
                          {account.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        {formatDateTime(account.createdAt)}
                      </td>
                      <td className="num">
                        {isSelf ? (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            <Shield size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            Protected
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => updateUser(account._id, { isActive: !account.isActive })}
                          >
                            {account.isActive ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
