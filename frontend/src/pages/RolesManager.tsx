import React, { useEffect, useMemo, useState } from 'react';

interface Role {
  id: number;
  name: string;
  description?: string | null;
}

const API_BASE = 'http://localhost:8000';

const RolesManager: React.FC = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [form, setForm] = useState<{ name: string; description?: string | null }>({ name: '', description: '' });

  const fetchRoles = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/roles/`);
      if (!res.ok) throw new Error('Failed to load roles');
      const data = await res.json();
      setRoles(data);
    } catch (e: any) {
      setError(e.message || 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRoles(); }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return roles.filter(r => r.name.toLowerCase().includes(q));
  }, [roles, query]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '' });
    setIsFormOpen(true);
  };

  const openEdit = (r: Role) => {
    setEditing(r);
    setForm({ name: r.name, description: r.description || '' });
    setIsFormOpen(true);
  };

  const saveRole = async () => {
    try {
      const isEdit = Boolean(editing);
      const method = isEdit ? 'PUT' : 'POST';
      const url = isEdit ? `${API_BASE}/roles/${editing!.id}` : `${API_BASE}/roles/`;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Save failed');
      setIsFormOpen(false);
      setEditing(null);
      await fetchRoles();
    } catch (e: any) {
      alert(e.message || 'Save failed');
    }
  };

  const deleteRole = async (id: number) => {
    if (!confirm('Delete this role?')) return;
    try {
      const res = await fetch(`${API_BASE}/roles/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchRoles();
    } catch (e: any) {
      alert(e.message || 'Delete failed');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Roles</h1>
        <button onClick={openCreate} className="btn-primary">New Role</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search roles..."
          className="input-field"
        />
        <button onClick={fetchRoles} className="btn-secondary">Refresh</button>
      </div>

      {loading && <div className="text-gray-600">Loading...</div>}
      {error && <div className="text-red-600">{error}</div>}

      <div className="bg-white rounded-lg shadow divide-y">
        {filtered.map((r) => (
          <div key={r.id} className="p-4 flex items-start justify-between">
            <div>
              <div className="font-semibold text-gray-900">{r.name}</div>
              <div className="text-gray-600 text-sm">{r.description}</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => openEdit(r)} className="btn-secondary">Edit</button>
              <button onClick={() => deleteRole(r.id)} className="btn-danger">Delete</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && !loading && (
          <div className="p-6 text-gray-500 text-center">No roles found</div>
        )}
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Edit Role' : 'New Role'}</h2>
            <div className="space-y-3">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Role name"
                className="input-field"
              />
              <input
                value={form.description || ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Description (optional)"
                className="input-field"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setIsFormOpen(false)} className="btn-secondary">Cancel</button>
              <button onClick={saveRole} className="btn-primary">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RolesManager;
