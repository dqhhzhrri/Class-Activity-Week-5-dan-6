let tasks = [];
let currentFilter = 'semua';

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

async function loadInitialData() {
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

  render();
}

function render() {
  const activeCount = tasks.filter((t) => !t.selesai).length;
  taskCounter.textContent = `${activeCount} tugas aktif`;

  taskList.replaceChildren();
  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item${task.selesai ? ' completed' : ''}`;
    li.dataset.id = task.id;
    li.textContent = `${task.judul} (${task.matkul} · ${task.deadline})`;
    taskList.appendChild(li);
  });
}

loadInitialData();