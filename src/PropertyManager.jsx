import { useEffect, useState, lazy, Suspense } from 'react';
import { Plus, RefreshCw, Archive, Building2, PencilRuler, Eye } from 'lucide-react';
const SceneStudio = lazy(() => import('./SceneStudio.jsx'));

const blank = { name: '', slug: '', category: 'Apartment', city: 'Jaipur', summary: '', price_from: '', featured: false };
const slugify = value => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function PropertyManager({ notify }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/properties');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load properties.');
      setItems(data.properties || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault(); setSaving(true); setError('');
    try {
      const response = await fetch('/api/properties', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form, slug: form.slug || slugify(form.name),
          price_from: form.price_from ? Number(form.price_from) : null,
          status: 'draft', scene_config: { editorStatus: 'pending', sceneType: 'procedural' },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not create property.');
      setItems(current => [data.property, ...current]);
      setEditing(data.property);
      setForm(blank); setShowForm(false); notify('Property draft created');
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  async function archive(item) {
    if (!window.confirm(`Archive “${item.name}”?`)) return;
    try {
      const response = await fetch(`/api/properties/${item.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'archived' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not archive property.');
      setItems(current => current.map(x => x.id === item.id ? data.property : x));
      notify('Property archived');
    } catch (err) { setError(err.message); }
  }

  if (editing) return <Suspense fallback={<div className="studio-overlay"><p>Loading 3D editor…</p></div>}><SceneStudio property={editing} onClose={() => { setEditing(null); load(); }} onUpdated={property => { setEditing(property); setItems(current => current.map(x => x.id === property.id ? property : x)); }} notify={notify}/></Suspense>;

  return <section className="property-manager">
    <div className="table-tools">
      <div><b>Property projects</b><p className="muted tiny">Create and manage the buildings and villas that our team will model.</p></div>
      <ButtonLike onClick={() => setShowForm(x => !x)}>{showForm ? 'Close' : 'Add property'} <Plus size={15}/></ButtonLike>
      <ButtonLike onClick={load} secondary><RefreshCw size={14}/> Refresh</ButtonLike>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {showForm && <form className="form-stack property-form" onSubmit={create}>
      <div className="form-grid">
        <Field label="Property / project name"><input required minLength={3} maxLength={120} value={form.name} onChange={e => setForm(x => ({ ...x, name: e.target.value, slug: slugify(e.target.value) }))} placeholder="e.g. The Garden Villas"/></Field>
        <Field label="URL slug"><input required value={form.slug} onChange={e => setForm(x => ({ ...x, slug: slugify(e.target.value) }))}/></Field>
        <Field label="Property type"><select value={form.category} onChange={e => setForm(x => ({ ...x, category: e.target.value }))}>{['Apartment','Villa','Residential Tower','Penthouse','Plot'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="City"><input value={form.city} maxLength={80} onChange={e => setForm(x => ({ ...x, city: e.target.value }))}/></Field>
        <Field label="Starting price (₹)"><input type="number" min="0" value={form.price_from} onChange={e => setForm(x => ({ ...x, price_from: e.target.value }))} placeholder="Optional"/></Field>
      </div>
      <Field label="Short description"><textarea rows={3} maxLength={500} value={form.summary} onChange={e => setForm(x => ({ ...x, summary: e.target.value }))} placeholder="Describe the property for buyers"/></Field>
      <label className="checkline"><input type="checkbox" checked={form.featured} onChange={e => setForm(x => ({ ...x, featured: e.target.checked }))}/> Feature this property when its 3D experience is ready.</label>
      <div className="notice column"><b>Draft only — 3D scene not assigned</b><small>This creates a private property record. It cannot be published until an administrator adds and verifies its 3D building, floor and interior scene.</small></div>
      <ButtonLike type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save property draft'} <Plus size={15}/></ButtonLike>
    </form>}
    {loading ? <p className="muted">Loading property records…</p> : !items.length ? <div className="empty"><Building2 size={32}/><h3>No property projects yet</h3><p>Add the first building or villa record. The 3D editor will attach its scene in the next phase.</p></div> :
      <div className="property-list">{items.map(item => <article className="property-row" key={item.id}>
        <div className="property-icon"><Building2 size={20}/></div>
        <div className="property-info"><b>{item.name}</b><span>{item.category} · {item.city || 'Location pending'}</span><small>{item.summary || 'No description added'}</small></div>
        <div className="property-state"><b>{item.status}</b><small>{item.scene_config?.editorStatus === 'ready' ? '3D scene ready' : '3D scene pending'}</small></div>
        {item.status !== 'archived' && <><button className="btn" onClick={() => setEditing(item)}><PencilRuler size={14}/> 3D editor</button><button className="icon-button" title="Archive property" onClick={() => archive(item)}><Archive size={16}/></button></>}
      </article>)}</div>}
    <p className="muted tiny">Buyers can never create property records or upload models. Only administrator accounts can access this manager.</p>
  </section>;
}

function Field({ label, children }) { return <label className="field"><span>{label}</span>{children}</label>; }
function ButtonLike({ children, onClick, type = 'button', disabled = false, secondary = false }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`btn ${secondary ? '' : 'gold'}`}>{children}</button>;
}
