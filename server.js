const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : ROOT;
const DB_DIR = path.join(DATA_DIR, 'data');
const DB_FILE = path.join(DB_DIR, 'roomie-db.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const SUPABASE_URL = String(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
const SUPABASE_BUCKET = String(process.env.SUPABASE_BUCKET || 'roomie-media');
const SUPABASE_STATE_TABLE = String(process.env.SUPABASE_STATE_TABLE || 'roomie_state');
const SUPABASE_STATE_ID = String(process.env.SUPABASE_STATE_ID || 'default');
const MAX_UPLOAD_FILES = 5;
const MAX_UPLOAD_VIDEOS = 1;
const MAX_UPLOAD_BODY_BYTES = 80 * 1024 * 1024;
const MAX_UPLOAD_FILE_BYTES = 4 * 1024 * 1024;
const MAX_UPLOAD_VIDEO_BYTES = 40 * 1024 * 1024;

const CATALOG_KEYS = [
  'ROLES', 'AREAS', 'SCHOOLS', 'AMENITIES', 'TRAITS', 'GENDERS', 'BATHS',
  'OCCUPANTS', 'STATS', 'TRUST_LADDER', 'STEPS', 'VALUES', 'FAQS',
  'LISTINGS', 'POSTS'
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ico': 'image/x-icon'
};

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov']);
const IMAGE_TYPE_EXTENSION = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};
const VIDEO_TYPE_EXTENSION = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov'
};

function loadCatalog() {
  const dataJs = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
  const exportExpr = `\n;({ ${CATALOG_KEYS.join(', ')} })`;
  return vm.runInNewContext(dataJs + exportExpr, { console });
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function nowIso() {
  return new Date().toISOString();
}

function createInitialDb() {
  const catalog = loadCatalog();
  return {
    listings: clone(catalog.LISTINGS),
    posts: clone(catalog.POSTS),
    users: [],
    threads: {},
    contacts: [],
    reports: [],
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
}

function useSupabase() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

function supabaseHeaders(extra = {}) {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    ...extra
  };
}

function ensureLocalDb() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    writeLocalDb(createInitialDb());
  }
}

function readLocalDb() {
  ensureLocalDb();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeLocalDb(db) {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  db.updatedAt = nowIso();
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

async function readSupabaseDb() {
  const endpoint = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(SUPABASE_STATE_TABLE)}?id=eq.${encodeURIComponent(SUPABASE_STATE_ID)}&select=state`;
  const response = await fetch(endpoint, {
    headers: supabaseHeaders({ accept: 'application/json' })
  });
  if (!response.ok) {
    throw new Error(`Supabase state read failed (${response.status})`);
  }
  const rows = await response.json();
  if (Array.isArray(rows) && rows[0]?.state) return rows[0].state;

  const initial = createInitialDb();
  await writeSupabaseDb(initial);
  return initial;
}

async function writeSupabaseDb(db) {
  db.updatedAt = nowIso();
  const endpoint = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(SUPABASE_STATE_TABLE)}?on_conflict=id`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: supabaseHeaders({
      'content-type': 'application/json',
      prefer: 'resolution=merge-duplicates,return=minimal'
    }),
    body: JSON.stringify({
      id: SUPABASE_STATE_ID,
      state: db,
      updated_at: db.updatedAt
    })
  });
  if (!response.ok) {
    throw new Error(`Supabase state write failed (${response.status})`);
  }
}

async function readDb() {
  if (useSupabase()) return readSupabaseDb();
  return readLocalDb();
}

async function writeDb(db) {
  if (useSupabase()) return writeSupabaseDb(db);
  writeLocalDb(db);
}

async function ensureSupabaseBucket() {
  if (!useSupabase()) return;
  const endpoint = `${SUPABASE_URL}/storage/v1/bucket`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: supabaseHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({
      id: SUPABASE_BUCKET,
      name: SUPABASE_BUCKET,
      public: false,
      file_size_limit: MAX_UPLOAD_VIDEO_BYTES,
      allowed_mime_types: [
        ...Object.keys(IMAGE_TYPE_EXTENSION),
        ...Object.keys(VIDEO_TYPE_EXTENSION)
      ]
    })
  });
  if (response.ok || [400, 409].includes(response.status)) return;
  throw new Error(`Supabase bucket setup failed (${response.status})`);
}

async function saveUploadedFile(filename, file) {
  if (!useSupabase()) {
    if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), file.data);
    return;
  }

  await ensureSupabaseBucket();
  const endpoint = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(SUPABASE_BUCKET)}/${encodeURIComponent(filename)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: supabaseHeaders({
      'content-type': file.type || 'application/octet-stream',
      'x-upsert': 'false'
    }),
    body: file.data
  });
  if (!response.ok) {
    throw new Error(`Supabase upload failed (${response.status})`);
  }
}

async function proxySupabaseUpload(res, uploadRelativePath) {
  const filename = path.basename(uploadRelativePath);
  if (!filename || filename !== uploadRelativePath) return notFound(res);

  const endpoint = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(SUPABASE_BUCKET)}/${encodeURIComponent(filename)}`;
  const response = await fetch(endpoint, {
    headers: supabaseHeaders()
  });
  if (!response.ok) return notFound(res);

  const contentType = response.headers.get('content-type') || MIME[path.extname(filename).toLowerCase()] || 'application/octet-stream';
  const body = Buffer.from(await response.arrayBuffer());
  res.writeHead(200, {
    'content-type': contentType,
    'cache-control': 'public, max-age=86400'
  });
  res.end(body);
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  res.end(body);
}

function notFound(res) {
  json(res, 404, { error: 'Not found' });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function readBuffer(req, limit = MAX_UPLOAD_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let failed = false;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > limit) {
        failed = true;
        reject(new Error('Upload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!failed) resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

function parseMultipartFiles(req, body) {
  const contentType = String(req.headers['content-type'] || '');
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!match) throw new Error('Missing multipart boundary');

  const boundary = Buffer.from('--' + (match[1] || match[2]));
  const headerBreak = Buffer.from('\r\n\r\n');
  const files = [];
  let cursor = body.indexOf(boundary);

  while (cursor !== -1) {
    cursor += boundary.length;
    if (body[cursor] === 45 && body[cursor + 1] === 45) break;
    if (body[cursor] === 13 && body[cursor + 1] === 10) cursor += 2;

    const headerEnd = body.indexOf(headerBreak, cursor);
    if (headerEnd === -1) break;

    const headers = body.slice(cursor, headerEnd).toString('utf8');
    const nextBoundary = body.indexOf(boundary, headerEnd + headerBreak.length);
    if (nextBoundary === -1) break;

    let contentEnd = nextBoundary;
    if (contentEnd >= 2 && body[contentEnd - 2] === 13 && body[contentEnd - 1] === 10) {
      contentEnd -= 2;
    }

    const disposition = headers.match(/content-disposition:([^\r\n]+)/i)?.[1] || '';
    const fieldName = disposition.match(/name="([^"]+)"/)?.[1] || '';
    const filename = disposition.match(/filename="([^"]*)"/)?.[1] || '';
    const type = (headers.match(/content-type:\s*([^\r\n;]+)/i)?.[1] || '').trim().toLowerCase();

    if (['images', 'videos'].includes(fieldName) && filename) {
      files.push({
        fieldName,
        filename,
        type,
        data: body.slice(headerEnd + headerBreak.length, contentEnd)
      });
    }

    cursor = nextBoundary;
  }

  return files;
}

function uploadFilename(originalName, contentType, kind = 'image') {
  const sourceExt = path.extname(String(originalName || '')).toLowerCase();
  const allowed = kind === 'video' ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS;
  const byType = kind === 'video' ? VIDEO_TYPE_EXTENSION : IMAGE_TYPE_EXTENSION;
  const ext = allowed.has(sourceExt) ? sourceExt : byType[contentType];
  if (!ext) return null;
  const stamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 9);
  return `${stamp}-${random}${ext}`;
}

function normalizeImages(payloadImages, id) {
  const fallback = [
    `https://picsum.photos/seed/${id}a/800/600`,
    `https://picsum.photos/seed/${id}b/500/500`,
    `https://picsum.photos/seed/${id}c/500/500`
  ];
  const uploaded = Array.isArray(payloadImages)
    ? payloadImages
        .map(src => cleanText(src, 300))
        .filter(src => src.startsWith('/uploads/') && !src.includes('..'))
        .slice(0, MAX_UPLOAD_FILES)
    : [];
  return uploaded.length ? uploaded : fallback;
}

function normalizeVideos(payloadVideos) {
  return Array.isArray(payloadVideos)
    ? payloadVideos
        .map(src => cleanText(src, 300))
        .filter(src => src.startsWith('/uploads/') && !src.includes('..'))
        .slice(0, MAX_UPLOAD_VIDEOS)
    : [];
}

function normalizeBilling(payloadBilling, fallbackExtra = 0) {
  const billing = payloadBilling && typeof payloadBilling === 'object' ? payloadBilling : {};
  const waterFee = Math.max(0, cleanNumber(billing.waterFee, 0));
  const serviceFee = Math.max(0, cleanNumber(billing.serviceFee, 0));
  const parkingFee = Math.max(0, cleanNumber(billing.parkingFee, 0));
  const otherFee = Math.max(0, cleanNumber(billing.otherFee, 0));
  const knownFixed = waterFee + serviceFee + parkingFee + otherFee;
  const fixedTotal = knownFixed || Math.max(0, cleanNumber(billing.fixedTotal, fallbackExtra));
  return {
    electricRate: Math.max(0, cleanNumber(billing.electricRate, 0)),
    waterFee,
    serviceFee: knownFixed ? serviceFee : fixedTotal,
    parkingFee,
    otherFee,
    fixedTotal,
    note: cleanText(billing.note, 300)
  };
}

function cleanText(value, max = 1000) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function stripVietnamese(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function scanTraits(catalog, text) {
  const normalized = stripVietnamese(text);
  return catalog.TRAITS
    .filter(trait => (trait.keywords || []).some(keyword => normalized.includes(stripVietnamese(keyword))))
    .map(trait => trait.id);
}

function scoreRisk(listing) {
  const text = stripVietnamese(`${listing.title} ${listing.desc}`);
  const suspicious = [
    'chuyen khoan truoc',
    'coc truoc khi xem',
    'khong can xem phong',
    'gia re bat thuong'
  ].some(term => text.includes(term));
  const veryCheap = listing.priceRoom < 1_200_000;
  const lowTrust = listing.author.trust < 2;
  return (suspicious ? 60 : 0) + (veryCheap ? 30 : 0) + (lowTrust ? 20 : 0);
}

function safeKey(value) {
  return stripVietnamese(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'guest';
}

function identityKey(user = {}) {
  return safeKey(user.email || user.phone || user.name || 'guest');
}

function sameIdentity(a = {}, b = {}) {
  const emailA = cleanText(a.email, 160).toLowerCase();
  const emailB = cleanText(b.email, 160).toLowerCase();
  if (emailA && emailB && emailA === emailB) return true;

  const phoneA = cleanText(a.phone, 40).replace(/\D/g, '');
  const phoneB = cleanText(b.phone, 40).replace(/\D/g, '');
  if (phoneA && phoneB && phoneA === phoneB) return true;

  const rawNameA = cleanText(a.name, 120);
  const rawNameB = cleanText(b.name, 120);
  const nameA = rawNameA ? safeKey(rawNameA) : '';
  const nameB = rawNameB ? safeKey(rawNameB) : '';
  return Boolean(nameA && nameB && nameA === nameB);
}

function normalizeReview(payload = {}) {
  const user = payload.user || {};
  const rating = Math.max(1, Math.min(5, Math.round(cleanNumber(payload.rating, 5))));
  return {
    id: `RV${Date.now()}${Math.floor(Math.random() * 1000)}`,
    reviewerKey: identityKey(user),
    name: cleanText(user.name || payload.name, 120) || 'Nguoi dung da xac minh',
    verified: Math.max(2, Math.min(3, cleanNumber(user.level || payload.verified, 2))),
    rating,
    text: cleanText(payload.text, 700),
    createdAt: nowIso()
  };
}

function threadKey(userName, participantName) {
  return `${safeKey(userName)}__${safeKey(participantName)}`;
}

function publicThreadsFor(db, userName) {
  const out = {};
  for (const thread of Object.values(db.threads || {})) {
    if (thread.userKey === safeKey(userName)) {
      out[thread.participant] = {
        topic: thread.topic,
        contact: thread.contact || {},
        msgs: thread.msgs || [],
        updatedAt: thread.updatedAt
      };
    }
  }
  return out;
}

function cleanContact(contact) {
  return {
    name: cleanText(contact?.name, 120),
    phone: cleanText(contact?.phone, 40),
    email: cleanText(contact?.email, 160)
  };
}

function ensureThread(db, userName, participantName, topic = 'Trao đổi', contact = {}) {
  const key = threadKey(userName, participantName);
  if (!db.threads[key]) {
    db.threads[key] = {
      id: key,
      user: cleanText(userName, 120),
      userKey: safeKey(userName),
      participant: cleanText(participantName, 120),
      topic: cleanText(topic, 200),
      contact: cleanContact(contact),
      msgs: [],
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
  } else if (contact && (contact.phone || contact.email)) {
    db.threads[key].contact = { ...(db.threads[key].contact || {}), ...cleanContact(contact) };
  }
  return db.threads[key];
}

function normalizeListing(catalog, payload, user) {
  const validTypes = new Set(['room', 'roommate', 'pass']);
  const validAreas = new Set(catalog.AREAS);
  const validBaths = new Set(catalog.BATHS.map(item => item.id));
  const validAmenities = new Set(catalog.AMENITIES.map(item => item.id));
  const validTraits = new Set(catalog.TRAITS.map(item => item.id));

  const priceRoom = Math.max(0, cleanNumber(payload.priceRoom, 0));
  const fallbackExtra = cleanNumber(payload.extra, cleanNumber(payload.priceTotal, priceRoom) - priceRoom);
  const billing = normalizeBilling(payload.billing, fallbackExtra);
  const title = cleanText(payload.title, 180);
  const desc = cleanText(payload.desc, 2000) || 'Người đăng chưa viết mô tả.';
  const autoTraits = scanTraits(catalog, `${title} ${desc}`);
  const pickedTraits = Array.isArray(payload.traits)
    ? payload.traits.filter(id => validTraits.has(id))
    : [];
  const traits = [...new Set([...pickedTraits, ...autoTraits])];

  const id = `U${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const author = {
    name: cleanText(user?.name || payload.author?.name || payload.authorName || 'Người dùng Roomie', 120),
    trust: Math.max(1, Math.min(3, cleanNumber(user?.level || payload.author?.trust || payload.authorTrust, 1))),
    responseRate: Math.max(50, Math.min(100, cleanNumber(payload.author?.responseRate, 100))),
    phone: cleanText(user?.phone || payload.author?.phone, 40),
    email: cleanText(user?.email || payload.author?.email, 160)
  };

  const listing = {
    id,
    type: validTypes.has(payload.type) ? payload.type : 'room',
    title,
    area: validAreas.has(payload.area) ? payload.area : catalog.AREAS[0],
    school: cleanText(payload.school, 120) || catalog.SCHOOLS[0],
    size: Math.max(8, cleanNumber(payload.size, 22)),
    priceRoom,
    priceTotal: priceRoom + billing.fixedTotal,
    billing,
    bath: validBaths.has(payload.bath) ? payload.bath : 'vskk',
    occupants: Math.max(1, Math.min(6, cleanNumber(payload.occupants, 2))),
    gender: ['nam', 'nu', 'any'].includes(payload.gender) ? payload.gender : 'any',
    amenities: Array.isArray(payload.amenities) ? payload.amenities.filter(id => validAmenities.has(id)) : [],
    traits: traits.length ? traits : ['sach-se'],
    desc,
    images: normalizeImages(payload.images, id),
    videos: normalizeVideos(payload.videos),
    author,
    reviews: Array.isArray(payload.reviews) ? payload.reviews.slice(0, 50) : [],
    stats: { views: 1, likes: 0, comments: 0, messages: 0, reviews: 0 },
    daysAgo: 0,
    createdAt: nowIso(),
    moderation: { risk: 0, status: 'approved', autoTraits }
  };

  listing.stats.reviews = listing.reviews.length;
  listing.moderation.risk = scoreRisk(listing);
  listing.moderation.status = listing.moderation.risk >= 50 ? 'needs_review' : 'approved';
  return listing;
}

async function handleApi(req, res, url) {
  const catalog = loadCatalog();

  if (req.method === 'GET' && url.pathname === '/api/health') {
    if (url.searchParams.get('deep') === '1') {
      try {
        const db = await readDb();
        return json(res, 200, {
          ok: true,
          service: 'roomie-api',
          storage: useSupabase() ? 'supabase' : 'local-json',
          counts: {
            listings: Array.isArray(db.listings) ? db.listings.length : 0,
            posts: Array.isArray(db.posts) ? db.posts.length : 0,
            users: Array.isArray(db.users) ? db.users.length : 0
          },
          time: nowIso()
        });
      } catch (error) {
        return json(res, 500, {
          ok: false,
          service: 'roomie-api',
          storage: useSupabase() ? 'supabase' : 'local-json',
          error: error.message || 'Deep health check failed',
          hint: useSupabase()
            ? 'Check SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and run supabase/schema.sql in Supabase SQL Editor.'
            : 'Local JSON fallback failed; check DATA_DIR permissions.',
          time: nowIso()
        });
      }
    }

    return json(res, 200, {
      ok: true,
      service: 'roomie-api',
      storage: useSupabase() ? 'supabase' : 'local-json',
      time: nowIso()
    });
  }

  const db = await readDb();

  if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
    return json(res, 200, {
      catalog: Object.fromEntries(CATALOG_KEYS.filter(key => !['LISTINGS', 'POSTS'].includes(key)).map(key => [key, catalog[key]])),
      listings: db.listings,
      posts: db.posts,
      counts: {
        listings: db.listings.length,
        posts: db.posts.length,
        users: db.users.length
      }
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/users/session') {
    const body = await readBody(req);
    const user = {
      id: safeKey(body.email || body.phone || body.name),
      name: cleanText(body.name, 120) || 'Người dùng Roomie',
      email: cleanText(body.email, 160),
      phone: cleanText(body.phone, 40),
      level: Math.max(1, Math.min(3, cleanNumber(body.level, 1))),
      updatedAt: nowIso()
    };
    const index = db.users.findIndex(item => item.id === user.id);
    if (index >= 0) db.users[index] = { ...db.users[index], ...user };
    else db.users.push({ ...user, createdAt: nowIso() });
    await writeDb(db);
    return json(res, 200, { user });
  }

  if (req.method === 'POST' && url.pathname === '/api/uploads') {
    const body = await readBuffer(req);
    const files = parseMultipartFiles(req, body);
    const saved = [];
    let imageCount = 0;
    let videoCount = 0;

    for (const file of files) {
      const kind = file.fieldName === 'videos' ? 'video' : 'image';
      if (kind === 'image' && imageCount >= MAX_UPLOAD_FILES) continue;
      if (kind === 'video' && videoCount >= MAX_UPLOAD_VIDEOS) continue;
      if (!file.data.length) continue;
      if (kind === 'image' && file.data.length > MAX_UPLOAD_FILE_BYTES) continue;
      if (kind === 'video' && file.data.length > MAX_UPLOAD_VIDEO_BYTES) continue;
      if (file.type && kind === 'image' && !file.type.startsWith('image/')) continue;
      if (file.type && kind === 'video' && !file.type.startsWith('video/')) continue;

      const filename = uploadFilename(file.filename, file.type, kind);
      if (!filename) continue;

      await saveUploadedFile(filename, file);
      if (kind === 'image') imageCount += 1;
      else videoCount += 1;
      saved.push({
        url: `/uploads/${filename}`,
        name: cleanText(path.basename(file.filename), 120),
        size: file.data.length,
        type: file.type || MIME[path.extname(filename)] || (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
        kind
      });
    }

    if (!saved.length) return json(res, 400, { error: 'No valid media uploaded' });
    return json(res, 201, {
      files: saved,
      images: saved.filter(file => file.kind === 'image'),
      videos: saved.filter(file => file.kind === 'video')
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/listings') {
    const body = await readBody(req);
    const listing = normalizeListing(catalog, body, body.user);
    if (!listing.title) return json(res, 400, { error: 'Listing title is required' });
    db.listings.unshift(listing);
    await writeDb(db);
    return json(res, 201, { listing });
  }

  const reviewMatch = url.pathname.match(/^\/api\/listings\/([^/]+)\/reviews$/);
  if (req.method === 'POST' && reviewMatch) {
    const body = await readBody(req);
    const listing = db.listings.find(item => item.id === decodeURIComponent(reviewMatch[1]));
    if (!listing) return notFound(res);

    const user = body.user || {};
    if (cleanNumber(user.level, 0) < 2) {
      return json(res, 403, { error: 'Only verified accounts can review' });
    }
    if (sameIdentity(user, listing.author)) {
      return json(res, 403, { error: 'You cannot review your own listing' });
    }

    const review = normalizeReview(body);
    if (!review.text) return json(res, 400, { error: 'Review text is required' });

    listing.reviews = Array.isArray(listing.reviews) ? listing.reviews : [];
    const existingIndex = listing.reviews.findIndex(item => item.reviewerKey === review.reviewerKey);
    if (existingIndex >= 0) {
      listing.reviews[existingIndex] = {
        ...listing.reviews[existingIndex],
        ...review,
        id: listing.reviews[existingIndex].id,
        createdAt: listing.reviews[existingIndex].createdAt,
        updatedAt: nowIso()
      };
    } else {
      listing.reviews.unshift(review);
    }
    listing.stats = listing.stats || {};
    listing.stats.reviews = listing.reviews.length;
    await writeDb(db);
    return json(res, existingIndex >= 0 ? 200 : 201, { listing, review });
  }

  const commentMatch = url.pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (req.method === 'POST' && commentMatch) {
    const body = await readBody(req);
    const post = db.posts.find(item => item.id === commentMatch[1]);
    if (!post) return notFound(res);
    const comment = {
      name: cleanText(body.name, 120) || 'Người dùng Roomie',
      text: cleanText(body.text, 1000),
      createdAt: nowIso()
    };
    if (!comment.text) return json(res, 400, { error: 'Comment text is required' });
    post.comments = post.comments || [];
    post.comments.push(comment);
    await writeDb(db);
    return json(res, 201, { post, comment });
  }

  const likeMatch = url.pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (req.method === 'POST' && likeMatch) {
    const body = await readBody(req);
    const post = db.posts.find(item => item.id === likeMatch[1]);
    if (!post) return notFound(res);
    const delta = body.liked ? 1 : -1;
    post.likes = Math.max(0, cleanNumber(post.likes, 0) + delta);
    await writeDb(db);
    return json(res, 200, { post });
  }

  if (req.method === 'POST' && url.pathname === '/api/reports') {
    const body = await readBody(req);
    const report = {
      id: `R${Date.now()}`,
      listingId: cleanText(body.listingId, 80),
      reporter: cleanText(body.reporter, 120) || 'Ẩn danh',
      reason: cleanText(body.reason, 1000) || 'Người dùng báo cáo tin đáng ngờ',
      createdAt: nowIso()
    };
    db.reports.push(report);
    await writeDb(db);
    return json(res, 201, { report });
  }

  if (req.method === 'POST' && url.pathname === '/api/contact') {
    const body = await readBody(req);
    const contact = {
      id: `C${Date.now()}`,
      name: cleanText(body.name, 120),
      email: cleanText(body.email, 160),
      message: cleanText(body.message, 2000),
      createdAt: nowIso()
    };
    if (!contact.name || !contact.email || !contact.message) {
      return json(res, 400, { error: 'Name, email and message are required' });
    }
    db.contacts.push(contact);
    await writeDb(db);
    return json(res, 201, { contact });
  }

  if (req.method === 'GET' && url.pathname === '/api/chat') {
    const user = url.searchParams.get('user') || 'Khách';
    return json(res, 200, { threads: publicThreadsFor(db, user) });
  }

  if (req.method === 'POST' && url.pathname === '/api/chat/open') {
    const body = await readBody(req);
    const user = cleanText(body.user, 120) || 'Khách';
    const name = cleanText(body.name, 120);
    if (!name) return json(res, 400, { error: 'Participant name is required' });
    const thread = ensureThread(db, user, name, body.topic, body.contact);
    await writeDb(db);
    return json(res, 200, { thread: { topic: thread.topic, contact: thread.contact || {}, msgs: thread.msgs, updatedAt: thread.updatedAt } });
  }

  if (req.method === 'POST' && url.pathname === '/api/chat/message') {
    const body = await readBody(req);
    const user = cleanText(body.user, 120) || 'Khách';
    const name = cleanText(body.name, 120);
    const text = cleanText(body.text, 1000);
    if (!name || !text) return json(res, 400, { error: 'Participant and message text are required' });
    const thread = ensureThread(db, user, name, body.topic, body.contact);
    thread.msgs.push({ me: true, text, createdAt: nowIso() });
    thread.updatedAt = nowIso();
    await writeDb(db);
    return json(res, 201, { thread: { topic: thread.topic, contact: thread.contact || {}, msgs: thread.msgs, updatedAt: thread.updatedAt } });
  }

  return notFound(res);
}

async function serveStatic(req, res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  if (pathname.startsWith('/uploads/')) {
    const uploadRelativePath = pathname.replace(/^\/uploads\//, '');
    if (useSupabase()) {
      return proxySupabaseUpload(res, uploadRelativePath);
    }
    const filePath = path.normalize(path.join(UPLOAD_DIR, uploadRelativePath));
    if (!filePath.startsWith(UPLOAD_DIR)) return notFound(res);
    return fs.readFile(filePath, (err, data) => {
      if (err) return notFound(res);
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'content-type': MIME[ext] || 'application/octet-stream'
      });
      res.end(data);
    });
  }
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) return notFound(res);
  fs.readFile(filePath, (err, data) => {
    if (err) return notFound(res);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream'
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      await serveStatic(req, res, url);
    }
  } catch (error) {
    json(res, 500, { error: error.message || 'Internal server error' });
  }
});

if (!useSupabase()) ensureLocalDb();
server.listen(PORT, HOST, () => {
  console.log(`Roomie MVP running at http://${HOST}:${PORT}`);
  console.log(`Roomie storage mode: ${useSupabase() ? 'supabase' : DATA_DIR}`);
});
