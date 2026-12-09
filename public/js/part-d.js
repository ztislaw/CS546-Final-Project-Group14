(() => {
  'use strict';
  const HISTORY_KEY = 'stevens-marketplace-recently-viewed';
  const LIMIT = 20;
  const validId = id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
  async function api(url, method = 'GET', body) {
    const response = await fetch(url, { method, headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Request failed. Please try again.');
    return result;
  }
  const show = (element, error) => { if (element) element.textContent = error.message || String(error); };
  function readHistory() {
    let data;
    try { data = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
    catch (e) { if (!(e instanceof SyntaxError)) throw e; data = []; }
    return Array.isArray(data) ? [...new Set(data.filter(validId).map(id => id.toLowerCase()))].slice(0, LIMIT) : [];
  }
  function renderHistory(container, listings) {
    container.replaceChildren();
    if (!listings.length) { container.textContent = 'No recently viewed listings.'; return; }
    for (const listing of listings) {
      const article = document.createElement('article'); article.className = 'part-d-card';
      const link = document.createElement('a'); link.href = `/listings/${listing._id}`; link.textContent = listing.title;
      const status = document.createElement('p'); status.textContent = `$${listing.price} · ${listing.status}`;
      article.append(link, status); container.append(article);
    }
  }
  async function history() {
    const section = document.querySelector('[data-history]');
    if (!section) return;
    const output = section.querySelector('[data-history-items]');
    const error = section.querySelector('[data-history-error]');
    let version = 0;
    section.querySelector('[data-clear-history]').addEventListener('click', () => {
      version++;
      try { localStorage.removeItem(HISTORY_KEY); error.textContent = ''; renderHistory(output, []); }
      catch (e) { show(error, e); }
    });
    try {
      let ids = readHistory();
      const detail = document.querySelector('.listing-detail[data-listing-id]');
      if (detail && validId(detail.dataset.listingId)) {
        const id = detail.dataset.listingId.toLowerCase();
        ids = [id, ...ids.filter(value => value !== id)].slice(0, LIMIT);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(ids));
      }
      const current = version;
      const result = await api('/recently-viewed', 'POST', { ids });
      if (version === current) renderHistory(output, result.listings);
    } catch (e) { show(error, new Error('Recently viewed history is unavailable. ' + e.message)); }
  }
  const filterForm = document.querySelector('[data-browse-filters]');
  filterForm?.addEventListener('submit', event => {
    const min = filterForm.elements.min, max = filterForm.elements.max;
    const error = filterForm.querySelector('[data-filter-error]');
    error.textContent = '';
    if (min.value && max.value && Number(min.value) > Number(max.value)) {
      event.preventDefault(); error.textContent = 'Minimum price cannot exceed maximum price.'; min.focus();
    }
  });
  const panel = document.querySelector('[data-interactions]');
  if (panel) {
    const error = panel.querySelector('[data-interaction-error]');
    const favorite = panel.querySelector('[data-favorite]');
    let saved = false;
    const updateButton = () => { favorite.textContent = saved ? 'Remove favorite' : 'Save favorite'; favorite.setAttribute('aria-pressed', String(saved)); };
    if (favorite) {
      api('/favorites').then(result => { saved = result.listings.some(l => l._id === panel.dataset.listingId); updateButton(); favorite.disabled = false; }).catch(e => { show(error, e); favorite.textContent = 'Favorites unavailable'; });
      favorite.addEventListener('click', async () => {
        favorite.disabled = true; error.textContent = '';
        try { saved = (await api(`/favorites/${panel.dataset.listingId}`, saved ? 'DELETE' : 'POST')).saved; updateButton(); }
        catch (e) { show(error, e); } finally { favorite.disabled = false; }
      });
    }
    const message = panel.querySelector('[data-message-seller]');
    message?.addEventListener('click', async () => {
      message.disabled = true; error.textContent = '';
      try { const result = await api('/conversations', 'POST', { listingId: panel.dataset.listingId }); location.assign(`/conversations/${result.id}`); }
      catch (e) { show(error, e); message.disabled = false; }
    });
  }
  for (const button of document.querySelectorAll('[data-remove-favorite]')) button.addEventListener('click', async () => {
    button.disabled = true;
    const card = button.closest('[data-saved-card]');
    try {
      await api(`/favorites/${button.dataset.removeFavorite}`, 'DELETE'); card.remove();
      const notice = document.querySelector('[data-favorites-notice]');
      notice.textContent = document.querySelector('[data-saved-card]') ? 'Favorite removed.' : 'No saved listings yet.';
    } catch (e) { show(card.querySelector('[data-favorite-error]'), e); button.disabled = false; }
  });
  const form = document.querySelector('[data-message-form]');
  form?.addEventListener('submit', async event => {
    event.preventDefault();
    const input = form.elements.text, error = form.querySelector('[data-message-error]'), button = form.querySelector('button');
    error.textContent = '';
    if (!input.value.trim() || input.value.length > 1000) { error.textContent = 'Message must contain 1–1,000 characters.'; return; }
    button.disabled = true;
    try {
      const { message } = await api(`/conversations/${form.dataset.threadId}/messages`, 'POST', { text: input.value });
      const row = document.createElement('p'), sender = document.createElement('strong'), text = document.createElement('span'), time = document.createElement('time');
      sender.textContent = 'You '; time.textContent = message.createdAt; time.dateTime = message.createdAt;
      text.textContent = message.text; text.className = 'part-d-message'; row.append(sender, time, document.createElement('br'), text);
      document.querySelector('[data-message-list]').append(row); row.scrollIntoView({ block: 'nearest' }); input.value = '';
    } catch (e) { show(error, e); } finally { button.disabled = false; }
  });
  history();
})();
