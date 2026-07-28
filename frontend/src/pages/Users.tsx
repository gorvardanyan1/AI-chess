import { useState, useEffect } from 'react';
import { apiService } from '../services/api.service';
import { Edit2, Trash2, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import type { User } from '../types/admin.types';

const ROLE_STYLES: Record<string, string> = {
  admin: 'text-accent-300 border-accent-400/50 bg-accent-500/10',
  manager: 'text-sage-400 border-sage-500/50 bg-sage-500/10',
  user: 'text-ink-300 border-ink-600 bg-ink-800/40',
};

export function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  async function loadUsers() {
    setIsLoading(true);
    try {
      const response = await apiService.getUsers(page, 10);
      if (response.success && response.data) {
        setUsers(response.data.users);
        setTotalPages(response.data.totalPages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this user? This action cannot be undone.')) return;

    try {
      await apiService.deleteUser(id);
      void loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  }

  async function handleSave(updates: Partial<User>) {
    if (!editingUser) return;

    try {
      await apiService.updateUser(editingUser.id, updates);
      setEditingUser(null);
      void loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    }
  }

  return (
    <div>
      <header className="mb-8 animate-fade-up">
        <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">Manage</p>
        <h1 className="font-serif text-4xl font-semibold text-ink-50">User Management</h1>
        <p className="text-ink-400 mt-1">Manage user accounts and permissions</p>
      </header>

      {error && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-6">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-crimson-300 hover:text-crimson-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
          Loading users...
        </div>
      ) : (
        <>
          <div className="glass-card rounded-2xl overflow-hidden animate-fade-up">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-800/60 text-left">
                    {['Username', 'Email', 'Role', 'Rating', 'Games', 'Status', 'Actions'].map((h) => (
                      <th key={h} className="px-5 py-3.5 text-[11px] uppercase tracking-wider font-semibold text-ink-400">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-ink-800/40 hover:bg-ink-800/20 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-ink-100">{user.username}</td>
                      <td className="px-5 py-3.5 text-ink-300">{user.email}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                            ROLE_STYLES[user.role] ?? ROLE_STYLES.user
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-ink-200">{user.rating}</td>
                      <td className="px-5 py-3.5 font-mono text-ink-200">{user.gamesPlayed}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-sm text-ink-300">
                          <span
                            className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-sage-500' : 'bg-ink-600'}`}
                          />
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditingUser(user)}
                            title="Edit user"
                            className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-accent-400/60 hover:text-accent-300 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => void handleDelete(user.id)}
                            title="Delete user"
                            className="w-8 h-8 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:border-crimson-500/60 hover:text-crimson-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-6 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-ghost px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="font-mono text-sm text-ink-400">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-ghost px-4 py-2 text-sm inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {editingUser && (
        <EditUserModal user={editingUser} onSave={(updates) => void handleSave(updates)} onClose={() => setEditingUser(null)} />
      )}
    </div>
  );
}

interface EditUserModalProps {
  user: User;
  onSave: (updates: Partial<User>) => void;
  onClose: () => void;
}

function EditUserModal({ user, onSave, onClose }: EditUserModalProps) {
  const [username, setUsername] = useState(user.username);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [isActive, setIsActive] = useState(user.isActive);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({ username, email, role, isActive });
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" />
      <div
        className="relative glass-card rounded-3xl max-w-md w-full p-8 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-serif text-2xl font-semibold text-ink-50 mb-6">Edit User</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="role" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              Role
            </label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as User['role'])}
              className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
            </select>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              id="isActive"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-accent-400"
            />
            <span className="text-sm text-ink-200">Active account</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 py-3 text-sm">
              Cancel
            </button>
            <button type="submit" className="btn-gold flex-1 py-3 text-sm">
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
