const STORAGE_KEY = 'task_tracker_kuliah_v1';

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentFilter = 'semua';

const form = document.getElementById('task-form');
const inputTitle = document.getElementById('task-title');
const inputCourse = document.getElementById('task-course');
const inputDeadline = document.getElementById('task-deadline');
const errorMsg = document.getElementById('error-msg');
const taskList = document.getElementById('task-list');
const taskCounter = document.getElementById('task-counter');
const filterBtns = document.querySelectorAll('.filter-btn');

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
    const sorted = [...tasks].sort((a, b) => a.deadline.localeCompare(b.deadline));

    const filtered = sorted.filter((task) => {
        if (currentFilter === 'aktif') return !task.selesai;
        if (currentFilter === 'selesai') return task.selesai;
        return true;
    });

    const activeCount = tasks.filter((t) => !t.selesai).length;
    taskCounter.textContent = `${activeCount} tugas aktif`;

    taskList.replaceChildren();

    if (filtered.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'empty-state';
        emptyLi.textContent = 'Belum ada tugas untuk ditampilkan.';
        taskList.appendChild(emptyLi);
        return;
    }

    filtered.forEach((task) => {
        const li = document.createElement('li');
        li.className = `task-item${task.selesai ? ' done' : ''}`;
        li.dataset.id = task.id;

        const leftDiv = document.createElement('div');
        leftDiv.className = 'task-left';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'task-checkbox';
        checkbox.checked = task.selesai;

        const infoDiv = document.createElement('div');
        infoDiv.className = 'task-info';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'task-title';
        titleSpan.textContent = task.judul;

        const metaDiv = document.createElement('div');
        metaDiv.className = 'task-meta';

        const matkulSpan = document.createElement('span');
        matkulSpan.className = 'meta-pill';
        matkulSpan.textContent = task.matkul;

        const deadlineSpan = document.createElement('span');
        deadlineSpan.className = 'meta-pill';
        deadlineSpan.textContent = `Deadline: ${task.deadline}`;

        metaDiv.append(matkulSpan, deadlineSpan);
        infoDiv.append(titleSpan, metaDiv);
        leftDiv.append(checkbox, infoDiv);

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = 'Hapus';

        li.append(leftDiv, deleteBtn);
        taskList.appendChild(li);
    });
}

form.addEventListener('submit', (e) => {
    e.preventDefault();

    const judul = inputTitle.value.trim();
    const matkul = inputCourse.value;
    const deadline = inputDeadline.value;

    if (judul.length < 3) {
        errorMsg.textContent = 'Judul tugas minimal 3 karakter.';
        inputTitle.focus();
        return;
    }

    if (!deadline) {
        errorMsg.textContent = 'Deadline wajib diisi.';
        inputDeadline.focus();
        return;
    }

    errorMsg.textContent = '';

    tasks.push({
        id: Date.now().toString(),
        judul,
        matkul,
        deadline,
        selesai: false
    });

    saveTasks();
    form.reset();
    render();
});

taskList.addEventListener('click', (e) => {
    const item = e.target.closest('.task-item');
    if (!item) return;

    const id = item.dataset.id;

    if (e.target.classList.contains('task-checkbox')) {
        const task = tasks.find((t) => t.id === id);
        if (task) {
            task.selesai = e.target.checked;
            saveTasks();
            render();
        }
    } else if (e.target.classList.contains('btn-delete')) {
        tasks = tasks.filter((t) => t.id !== id);
        saveTasks();
        render();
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

render();