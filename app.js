let tasks = [];
let currentFilter = 'semua';
let searchQuery = '';
let status = 'loading'; // 'loading' | 'error' | 'ready'
let loadError = '';

const form = document.getElementById('task-form');
const inputTitle = document.getElementById('task-title');
const inputCourse = document.getElementById('task-course');
const inputDeadline = document.getElementById('task-deadline');
const submitBtn = document.getElementById('submit-btn');
const errorMsg = document.getElementById('error-msg');
const taskList = document.getElementById('task-list');
const taskCounter = document.getElementById('task-counter');
const filterBtns = document.querySelectorAll('.filter-btn');
const searchInput = document.getElementById('search-input');

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request gagal (HTTP ${res.status})`;
    try {
      const data = await res.json();
      if (data && data.message) message = data.message;
    } catch {}
    throw new Error(message);
  }

  if (res.status === 204) return null;
  return res.json();
}

function render() {
  const activeCount = tasks.filter((t) => !t.selesai).length;
  taskCounter.textContent = `${activeCount} tugas aktif`;

  taskList.replaceChildren();

  if (status === 'loading') {
    for (let i = 0; i < 3; i++) {
      const li = document.createElement('li');
      li.className = 'skeleton-item';
      const line1 = document.createElement('div');
      line1.className = 'skeleton-line';
      const line2 = document.createElement('div');
      line2.className = 'skeleton-line short';
      li.append(line1, line2);
      taskList.appendChild(li);
    }
    return;
  }

  if (status === 'error') {
    const li = document.createElement('li');
    li.className = 'state-box error';

    const p = document.createElement('p');
    p.textContent = loadError || 'Gagal memuat data dari server.';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn-retry';
    retryBtn.textContent = 'Coba lagi';

    li.append(p, retryBtn);
    taskList.appendChild(li);
    return;
  }

  const q = searchQuery.toLowerCase();
  const filtered = [...tasks]
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .filter((task) => {
      if (currentFilter === 'aktif' && task.selesai) return false;
      if (currentFilter === 'selesai' && !task.selesai) return false;
      if (q && !task.judul.toLowerCase().includes(q) && !task.matkul.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

  if (filtered.length === 0) {
    const li = document.createElement('li');
    li.className = 'state-box';
    li.textContent = 'Belum ada tugas untuk ditampilkan.';
    taskList.appendChild(li);
    return;
  }

  filtered.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item${task.selesai ? ' completed' : ''}`;
    li.dataset.id = task.id;

    const infoDiv = document.createElement('div');
    infoDiv.className = 'task-info';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.selesai;

    const detailsDiv = document.createElement('div');
    detailsDiv.className = 'task-details';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'task-title-text';
    titleSpan.textContent = task.judul;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'task-meta';
    metaSpan.textContent = `${task.matkul} · deadline ${task.deadline}`;

    detailsDiv.append(titleSpan, metaSpan);
    infoDiv.append(checkbox, detailsDiv);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '✕';
    deleteBtn.setAttribute('aria-label', 'Hapus tugas');

    li.append(infoDiv, deleteBtn);
    taskList.appendChild(li);
  });
}

async function loadInitialData() {
  status = 'loading';
  loadError = '';
  render();

  try {
    const [tugasData, matkulData] = await Promise.all([
      api('/api/tugas'),
      api('/api/matkul'),
    ]);

    tasks = Array.isArray(tugasData) ? tugasData : [];

    inputCourse.replaceChildren();
    matkulData.forEach((mk) => {
      const opt = document.createElement('option');
      opt.value = mk;
      opt.textContent = mk;
      inputCourse.appendChild(opt);
    });

    status = 'ready';
  } catch (err) {
    status = 'error';
    loadError = err.message || 'Tidak dapat terhubung ke server.';
  }

  render();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.textContent = '';

  const payload = {
    judul: inputTitle.value.trim(),
    matkul: inputCourse.value,
    deadline: inputDeadline.value,
  };

  submitBtn.disabled = true;
  const originalLabel = submitBtn.textContent;
  submitBtn.textContent = 'Mengirim...';

  try {
    const created = await api('/api/tugas', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    tasks.push(created);
    form.reset();
    status = 'ready';
    render();
  } catch (err) {
    errorMsg.textContent = err.message || 'Gagal menambah tugas.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalLabel;
  }
});

taskList.addEventListener('click', async (e) => {
  if (e.target.classList.contains('btn-retry')) {
    loadInitialData();
    return;
  }

  const item = e.target.closest('.task-item');
  if (!item) return;

  const id = item.dataset.id;
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  if (e.target.type === 'checkbox') {
    const prevSelesai = task.selesai;
    task.selesai = e.target.checked;
    errorMsg.textContent = '';
    render();

    try {
      const updated = await api(`/api/tugas/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ selesai: task.selesai }),
      });
      const idx = tasks.findIndex((t) => t.id === id);
      if (idx !== -1) tasks[idx] = updated;
      render();
    } catch (err) {
      task.selesai = prevSelesai;
      errorMsg.textContent = err.message || 'Gagal memperbarui status tugas.';
      render();
    }
  }

  if (e.target.classList.contains('delete-btn')) {
    const prevTasks = [...tasks];
    tasks = tasks.filter((t) => t.id !== id);
    errorMsg.textContent = '';
    render();

    try {
      await api(`/api/tugas/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    } catch (err) {
      tasks = prevTasks;
      errorMsg.textContent = err.message || 'Gagal menghapus tugas.';
      render();
    }
  }
});

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('on'));
    btn.classList.add('on');
    currentFilter = btn.dataset.filter;
    render();
  });
});

let debounceTimer = null;
searchInput.addEventListener('input', (e) => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    searchQuery = e.target.value.trim();
    render();
  }, 250);
});

loadInitialData();