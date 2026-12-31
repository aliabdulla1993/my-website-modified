(() => {
  const form = document.getElementById('editor');
  const message = document.getElementById('message');
  const drafts = document.getElementById('drafts');
  const published = document.getElementById('published');
  let token = '';
  let items = [];
  let current = null;
  let kind = 'projects';
  let filter = 'all';

  const request = async (url, body) => {
    const options = body ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify(body)
    } : {};
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  };

  function showError(error) {
    message.textContent = `Error: ${error.message}`;
  }

  function listEntries(container, filtered, snapshot) {
    container.replaceChildren();
    if (!filtered.length) {
      container.textContent = 'None yet.';
      return;
    }
    filtered.forEach(item => {
      const button = document.createElement('button');
      const title = document.createElement('span');
      const detail = document.createElement('small');
      button.type = 'button';
      button.className = 'entry';
      title.textContent = item[snapshot].title;
      detail.textContent = `${item.kind === 'projects' ? 'Project' : 'Article'}${item.draft && item.published ? ' · unpublished changes' : ''}`;
      button.append(title, detail);
      button.addEventListener('click', () => open(item.kind, item));
      container.append(button);
    });
  }

  async function refresh() {
    items = (await request('/api/items')).items;
    renderLibrary();
  }

  function renderLibrary() {
    const visible = items.filter(item => filter === 'all' || item.kind === filter);
    listEntries(drafts, visible.filter(item => item.draft), 'draft');
    listEntries(published, visible.filter(item => item.published), 'published');
  }

  function open(type, item = null) {
    kind = type;
    current = item;
    form.reset();
    form.hidden = false;
    document.getElementById('welcome').hidden = true;
    document.getElementById('form-title').textContent = `${item ? 'Edit' : 'New'} ${kind === 'projects' ? 'project' : 'article'}`;
    document.getElementById('item-status').textContent = item
      ? `${item.published ? 'Published' : 'Not published'}${item.draft && item.published ? ' · draft changes not yet published' : ''} · ID: ${item.id}`
      : 'New content is private until published.';
    document.querySelectorAll('.project-field').forEach(element => { element.hidden = kind !== 'projects'; });
    document.querySelectorAll('.article-field').forEach(element => { element.hidden = kind !== 'articles'; });
    document.getElementById('delete').hidden = !item;
    document.getElementById('unpublish').hidden = !item?.published;
    const content = item?.draft || item?.published || {};
    for (const element of form.querySelectorAll('[name]')) element.value = content[element.name] || '';
    const assets = document.getElementById('assets');
    assets.replaceChildren();
    (content.assets || []).forEach(asset => {
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      const text = document.createElement('span');
      label.className = 'asset';
      checkbox.type = 'checkbox';
      checkbox.value = asset.stored;
      checkbox.dataset.remove = 'true';
      text.textContent = `Remove ${asset.role}: ${asset.name}${asset.role === 'article_image' ? ` · Markdown: ![Description](media:${asset.name})` : ''}`;
      label.append(checkbox, text);
      assets.append(label);
    });
    message.textContent = '';
    form.elements.title.focus();
  }

  const encodeFile = file => new Promise((resolve, reject) => {
    if (file.size > 50 * 1024 * 1024) return reject(new Error(`${file.name} exceeds 50 MB.`));
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const action = event.submitter.dataset.action;
    if (action === 'unpublish' && !confirm('Remove this item from the public site? A draft will be kept.')) return;
    let previewWindow = null;
    if (action === 'preview') previewWindow = window.open('about:blank', '_blank');
    const buttons = form.querySelectorAll('button');
    buttons.forEach(button => { button.disabled = true; });
    message.textContent = 'Saving…';
    try {
      const fields = Object.fromEntries([...form.querySelectorAll('[name]')].map(element => [element.name, element.value]));
      const uploads = [];
      for (const input of form.querySelectorAll('[data-role]')) {
        for (const file of input.files) uploads.push({ role: input.dataset.role, name: file.name, data: await encodeFile(file) });
      }
      const removeAssets = [...form.querySelectorAll('[data-remove]:checked')].map(input => input.value);
      const result = await request('/api/save', { kind, id: current?.id || '', fields, uploads, removeAssets, action: action === 'preview' ? 'draft' : action });
      current = result.item;
      await refresh();
      open(kind, current);
      if (action === 'preview') {
        const preview = await request('/api/preview', { kind, id: current.id });
        if (previewWindow) previewWindow.location.href = preview.url;
        else message.textContent = `Preview ready: ${location.origin}${preview.url} (allow pop-ups to open it automatically).`;
      }
      if (!message.textContent) message.textContent = action === 'publish' ? 'Published to the local static site. Deploy it to update the public website.' : action === 'unpublish' ? 'Unpublished; draft retained.' : 'Draft saved.';
    } catch (error) {
      if (previewWindow) previewWindow.close();
      showError(error);
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  });

  document.getElementById('delete').addEventListener('click', async () => {
    if (!current || !confirm('Permanently delete this item and remove any published copy?')) return;
    try {
      await request('/api/delete', { kind, id: current.id });
      await refresh();
      current = null;
      form.hidden = true;
      document.getElementById('welcome').hidden = false;
      message.textContent = 'Content deleted.';
    } catch (error) { showError(error); }
  });
  document.getElementById('new-project').addEventListener('click', () => open('projects'));
  document.getElementById('new-article').addEventListener('click', () => open('articles'));
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    renderLibrary();
  }));
  document.getElementById('preview-site').addEventListener('click', async () => {
    const previewWindow = window.open('about:blank', '_blank');
    try {
      const preview = await request('/api/preview', {});
      if (previewWindow) previewWindow.location.href = preview.url;
      else message.textContent = `Preview ready: ${location.origin}${preview.url} (allow pop-ups to open it automatically).`;
    } catch (error) {
      if (previewWindow) previewWindow.close();
      showError(error);
    }
  });
  request('/api/session').then(session => { token = session.token; return refresh(); }).catch(showError);
})();
