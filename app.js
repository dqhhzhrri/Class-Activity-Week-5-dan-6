let tasks = [];
let currentFilter = 'semua';
let status = 'loading'; // 'loading' | 'error' | 'ready'
let loadError = '';

const inputCourse = document.getElementById('task-course');
const taskList = document.getElementById('task-list');
const taskCounter = document.getElementById('task-counter');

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

  const filtered = [...tasks]
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .filter((task) => {
      if (currentFilter === 'aktif' && task.selesai) return false;
      if (currentFilter === 'selesai' && !task.selesai) return false;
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

loadInitialData();