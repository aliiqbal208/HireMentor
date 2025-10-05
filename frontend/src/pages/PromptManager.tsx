import React, { useEffect, useMemo, useState } from 'react';

interface Prompt {
  id: number;
  title: string;
  description?: string;
  template: string;
  role_tags: string[];
  author?: string;
  is_published: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

interface PromptCreatePayload {
  title: string;
  description?: string;
  template: string;
  role_tags: string[];
  author?: string;
  is_published?: boolean;
}

const API_BASE = 'http://localhost:8000';

const PromptManager: React.FC = () => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [query, setQuery] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Prompt | null>(null);

  const [form, setForm] = useState<PromptCreatePayload>({
    title: '',
    description: '',
    template: '',
    role_tags: [],
    author: '',
    is_published: false,
  });

  const fetchPrompts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.append('role', roleFilter);
      if (query) params.append('q', query);
      const res = await fetch(`${API_BASE}/prompts/?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load prompts');
      const data = await res.json();
      setPrompts(data);
    } catch (e: any) {
      setError(e.message || 'Failed to load prompts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrompts();
  }, []);

  const allRoles = useMemo(() => {
    const s = new Set<string>();
    prompts.forEach(p => p.role_tags?.forEach(r => s.add(r)));
    return Array.from(s).sort();
  }, [prompts]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', description: '', template: '', role_tags: [], author: '', is_published: false });
    setIsFormOpen(true);
  };

  const openEdit = (p: Prompt) => {
    setEditing(p);
    setForm({
      title: p.title,
      description: p.description || '',
      template: p.template,
      role_tags: p.role_tags || [],
      author: p.author || '',
      is_published: p.is_published,
    });
    setIsFormOpen(true);
  };

  const savePrompt = async () => {
    try {
      const isEdit = Boolean(editing);
      const method = isEdit ? 'PUT' : 'POST';
      const url = isEdit ? `${API_BASE}/prompts/${editing!.id}` : `${API_BASE}/prompts/`;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Save failed');
      setIsFormOpen(false);
      setEditing(null);
      await fetchPrompts();
    } catch (e: any) {
      alert(e.message || 'Save failed');
    }
  };

  const deletePrompt = async (id: number) => {
    if (!confirm('Delete this prompt?')) return;
    try {
      const res = await fetch(`${API_BASE}/prompts/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchPrompts();
    } catch (e: any) {
      alert(e.message || 'Delete failed');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Prompt Manager</h1>
        <button onClick={openCreate} className="btn-primary">New Prompt</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title..."
          className="input-field"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="input-field"
        >
          <option value="">All Roles</option>
          {allRoles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <button onClick={fetchPrompts} className="btn-secondary">Refresh</button>
      </div>

      {loading && <div className="text-gray-600">Loading...</div>}
      {error && <div className="text-red-600">{error}</div>}

      <div className="bg-white rounded-lg shadow divide-y">
        {prompts.map((p) => (
          <div key={p.id} className="p-4 flex items-start justify-between">
            <div>
              <div className="font-semibold text-gray-900">{p.title} {p.is_published && <span className="ml-2 text-green-600 text-xs">Published</span>}</div>
              <div className="text-gray-600 text-sm">{p.description}</div>
              <div className="text-xs text-gray-500 mt-1">Roles: {p.role_tags?.join(', ') || '—'} • v{p.version}</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => openEdit(p)} className="btn-secondary">Edit</button>
              <button onClick={() => deletePrompt(p.id)} className="btn-danger">Delete</button>
            </div>
          </div>
        ))}
        {prompts.length === 0 && !loading && (
          <div className="p-6 text-gray-500 text-center">No prompts found</div>
        )}
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl p-6">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Edit Prompt' : 'New Prompt'}</h2>

            <div className="space-y-3">
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Title"
                className="input-field"
              />
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Description"
                className="input-field"
              />
              <textarea
                value={form.template}
                onChange={(e) => setForm({ ...form, template: e.target.value })}
                placeholder="Prompt template (use {{role}}, {{cv_summary}}, etc.)"
                className="input-field h-40"
              />
              <input
                value={form.role_tags.join(', ')}
                onChange={(e) => setForm({ ...form, role_tags: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                placeholder="Role tags (comma-separated)"
                className="input-field"
              />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                />
                <span className="text-sm text-gray-700">Published</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setIsFormOpen(false)} className="btn-secondary">Cancel</button>
              <button onClick={savePrompt} className="btn-primary">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromptManager;
