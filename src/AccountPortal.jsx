import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, Heart, LogOut, MapPin, Trash2, CalendarDays, MessageSquare } from 'lucide-react';

export default function AccountPortal({ user, onBrowse, onSignOut, onAdmin }) {
  const [saved, setSaved] = useState([]);
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAccount() {
    setLoading(true); setError('');
    try {
      const [favoritesResponse, propertiesResponse, inquiriesResponse] = await Promise.all([
        fetch('/api/favorites'), fetch('/api/properties'), fetch('/api/inquiries')
      ]);
      const favoritesData = favoritesResponse.ok ? await favoritesResponse.json() : { favorites: [] };
      const propertiesData = propertiesResponse.ok ? await propertiesResponse.json() : { properties: [] };
      const inquiriesData = inquiriesResponse.ok ? await inquiriesResponse.json() : { inquiries: [] };
      const ids = (favoritesData.favorites || []).map(item => item.property_id);
      setSaved(ids);
      setProperties((propertiesData.properties || []).filter(item => ids.includes(item.id)));
      setInquiries(inquiriesData.inquiries || []);
      if (!favoritesResponse.ok || !propertiesResponse.ok || !inquiriesResponse.ok) {
        setError('Some account details could not be loaded. Refresh to retry.');
      }
    } catch (err) { setError(err.message || 'Could not load account details.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadAccount(); }, []);

  async function remove(id) {
    try {
      const response = await fetch('/api/favorites?property_id=' + encodeURIComponent(id), { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not remove saved property.');
      setSaved(items => items.filter(item => item !== id));
      setProperties(items => items.filter(item => item.id !== id));
    } catch (err) { setError(err.message); }
  }

  const statusLabel = value => ({ new: 'New', contacted: 'Contacted', visit_scheduled: 'Visit scheduled', closed: 'Closed' }[value] || value);
  const typeLabel = value => ({ site_visit: 'Site visit', callback: 'Callback', purchase: 'Purchase enquiry' }[value] || value);

  return <main className="account-portal">
    <header>
      <button className="btn" onClick={onBrowse}><ArrowLeft size={15}/> Back to properties</button>
      <div className="account-header-actions">{user.role === 'admin' && <button className="btn gold" onClick={onAdmin}>Admin workspace</button>}<button className="btn" onClick={onSignOut}><LogOut size={15}/> Sign out</button></div>
    </header>
    <section className="account-welcome">
      <span className="eyebrow">VULTUSGO · YOUR ACCOUNT</span>
      <h1>Welcome, {user.name || 'home seeker'}.</h1>
      <p>{user.email} · {user.role === 'admin' ? 'Administrator account' : 'Buyer account'}</p>
      <button className="btn gold" onClick={onBrowse}>Explore properties <Building2 size={15}/></button>
    </section>
    {error && <p className="error" role="alert">{error}</p>}
    <section className="account-saved">
      <div><span className="eyebrow">YOUR COLLECTION</span><h2>Saved properties</h2></div>
      {loading ? <p>Loading saved properties…</p> : !saved.length ?
        <div className="empty"><Heart size={30}/><h3>No saved properties yet</h3><p>Save a building or villa while exploring the property collection. It will appear here.</p><button className="btn gold" onClick={onBrowse}>Explore properties</button></div> :
        <div className="account-property-list">{properties.map(property => <article key={property.id}>
          <div><Building2 size={22}/></div><section><b>{property.name}</b><small>{property.category} · <MapPin size={12}/>{property.city || 'India'}</small><p>{property.summary || 'Explore the 3D property experience.'}</p></section>
          <button className="icon-button" aria-label={'Remove ' + property.name + ' from saved properties'} onClick={() => remove(property.id)}><Trash2 size={16}/></button>
        </article>)}</div>}
    </section>
    <section className="account-saved account-inquiries">
      <div><span className="eyebrow">YOUR ACTIVITY</span><h2>Enquiries & site visits</h2></div>
      {loading ? <p>Loading enquiries…</p> : !inquiries.length ?
        <div className="empty"><MessageSquare size={30}/><h3>No enquiries yet</h3><p>Requests you send from a building or villa page will be listed here.</p></div> :
        <div className="account-inquiry-list">{inquiries.map(item => <article key={item.id}>
          <div className="account-inquiry-icon"><CalendarDays size={20}/></div>
          <section><b>{item.properties?.name || 'Property enquiry'}</b><small>{typeLabel(item.request_type)} · {new Date(item.created_at).toLocaleDateString('en-IN')}</small>
            {item.message && <p>{item.message}</p>}
          </section>
          <span className={'account-inquiry-status status-' + item.status}>{statusLabel(item.status)}</span>
        </article>)}</div>}
    </section>
    <p className="account-footnote">Buyer accounts can explore, save properties and send enquiries. Only authorised administrators can create buildings, edit 3D scenes or import assets.</p>
  </main>;
}
