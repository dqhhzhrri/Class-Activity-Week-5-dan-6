(function () {
  const DB_KEY = 'mock_api_tugas_v2';
  let mode = 'normal'; // 'normal' | 'lambat' | 'offline'

  const MATKUL_LIST = [
    'Pemrograman Web',
    'Basis Data',
    'Struktur Data & Algoritma',
    'Jaringan Komputer',
    'Sistem Operasi',
  ];

  const DEFAULT_TUGAS = [
    {
      id: '1',
      judul: 'Lab 10 event delegation',
      matkul: 'Pemrograman Web',
      deadline: '2026-10-08',
      selesai: false,
    },
    {
      id: '2',
      judul: 'Ringkasan materi async/await',
      matkul: 'Pemrograman Web',
      deadline: '2026-10-10',
      selesai: false,
    },
  ];

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      return raw ? JSON.parse(raw) : [...DEFAULT_TUGAS];
    } catch {
      return [...DEFAULT_TUGAS];
    }
  }

  function saveDB(data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function makeResponse(body, status = 200) {
    const isNoContent = status === 204;
    return new Response(isNoContent ? null : JSON.stringify(body), {
      status,
      headers: isNoContent ? {} : { 'Content-Type': 'application/json' },
    });
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.startsWith('/api/')) {
      return originalFetch(input, init);
    }

    const method = (init.method || 'GET').toUpperCase();

    if (mode === 'offline') {
      await delay(300);
      throw new TypeError('Failed to fetch (simulasi offline)');
    }
    if (mode === 'lambat') {
      await delay(1800);
    } else {
      await delay(250);
    }

    const db = loadDB();

    if (url === '/api/matkul' && method === 'GET') {
      return makeResponse(MATKUL_LIST, 200);
    }

    if (url === '/api/tugas' && method === 'GET') {
      return makeResponse(db, 200);
    }

    if (url === '/api/tugas' && method === 'POST') {
      let body = {};
      try {
        body = JSON.parse(init.body || '{}');
      } catch {
        return makeResponse({ message: 'Format JSON tidak valid.' }, 400);
      }

      const judul = (body.judul || '').trim();
      const matkul = (body.matkul || '').trim();
      const deadline = body.deadline || '';

      if (judul.length < 3) {
        return makeResponse({ message: 'Judul tugas minimal 3 karakter.' }, 400);
      }
      if (!deadline) {
        return makeResponse({ message: 'Deadline wajib diisi.' }, 400);
      }

      const newTask = {
        id: Date.now().toString(),
        judul,
        matkul: matkul || MATKUL_LIST[0],
        deadline,
        selesai: false,
      };
      db.push(newTask);
      saveDB(db);
      return makeResponse(newTask, 201);
    }

    const matchId = url.match(/^\/api\/tugas\/([^/]+)$/);
    if (matchId && method === 'PATCH') {
      const id = decodeURIComponent(matchId[1]);
      const idx = db.findIndex((t) => t.id === id);
      if (idx === -1) {
        return makeResponse({ message: 'Tugas tidak ditemukan.' }, 404);
      }
      const patch = JSON.parse(init.body || '{}');
      db[idx] = { ...db[idx], ...patch, id };
      saveDB(db);
      return makeResponse(db[idx], 200);
    }

    if (matchId && method === 'DELETE') {
      const id = decodeURIComponent(matchId[1]);
      const idx = db.findIndex((t) => t.id === id);
      if (idx === -1) {
        return makeResponse({ message: 'Tugas tidak ditemukan.' }, 404);
      }
      db.splice(idx, 1);
      saveDB(db);
      return makeResponse(null, 204);
    }

    return makeResponse({ message: 'Endpoint tidak ditemukan.' }, 404);
  };

  window.__API = {
    setMode(nextMode) {
      if (!['normal', 'lambat', 'offline'].includes(nextMode)) {
        console.warn('Mode valid: "normal", "lambat", "offline"');
        return;
      }
      mode = nextMode;
      console.info(`[__API] mode jaringan diubah ke: ${mode}`);
    },
    getMode() {
      return mode;
    },
    reset() {
      localStorage.removeItem(DB_KEY);
      console.info('[__API] database di-reset ke data awal.');
    },
  };
})();