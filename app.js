/* =========================================================
   APP.JS — BỘ NÃO CỦA WEBSITE
   Chia làm 8 phần, mỗi phần có tiêu đề rõ ràng:
   1. Tiện ích chung      5. Bảng tin & thuật toán xếp hạng
   2. Trạng thái & bộ lọc 6. Tài khoản & xác thực
   3. Tính độ hợp gu      7. Đăng tin
   4. Hiển thị thẻ tin    8. Chat + khởi động trang
   ========================================================= */

/* ============ 1. TIỆN ÍCH CHUNG ============ */
const $  = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];

/** Đổi 3200000 thành "3,2tr" cho gọn */
function money(n){
  if(n >= 1000000){
    const tr = n/1000000;
    return (tr % 1 === 0 ? tr : tr.toFixed(1).replace('.', ',')) + 'tr';
  }
  return Math.round(n/1000) + 'k';
}
function moneyFull(n){ return n.toLocaleString('vi-VN') + 'đ'; }
function initials(name){
  const p = name.trim().split(' ');
  return (p[0][0] + p[p.length-1][0]).toUpperCase();
}
function labelOf(list, id){ const f = list.find(x => x.id === id); return f ? f.label : id; }
function timeAgo(d){ return d === 0 ? 'Hôm nay' : d === 1 ? 'Hôm qua' : d + ' ngày trước'; }

let toastTimer;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.hidden = true, 3200);
}

/** Lưu / đọc dữ liệu trong trình duyệt (giữ được sau khi tải lại trang) */
const store = {
  get(k, fb){ try{ return JSON.parse(localStorage.getItem('roomie_' + k)) ?? fb; }catch{ return fb; } },
  set(k, v){ try{ localStorage.setItem('roomie_' + k, JSON.stringify(v)); }catch{} }
};

async function apiRequest(path, options = {}){
  const init = {
    ...options,
    headers: { 'Content-Type':'application/json', ...(options.headers || {}) }
  };
  if(init.body && typeof init.body !== 'string') init.body = JSON.stringify(init.body);
  const res = await fetch(path, init);
  const data = await res.json().catch(() => null);
  if(!res.ok) throw new Error(data?.error || 'Không gọi được API');
  return data;
}

const MAX_UPLOAD_IMAGES = 5;
const MAX_UPLOAD_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_UPLOAD_VIDEOS = 1;
const MAX_UPLOAD_VIDEO_BYTES = 40 * 1024 * 1024;

function fileSizeLabel(bytes){
  return bytes >= 1024 * 1024
    ? (bytes / 1024 / 1024).toFixed(1).replace('.', ',') + 'MB'
    : Math.ceil(bytes / 1024) + 'KB';
}

function isImageFile(file){
  return file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif)$/i.test(file.name);
}

function isVideoFile(file){
  return file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
}

function fallbackListingImages(seed = Date.now()){
  const key = encodeURIComponent(String(seed));
  return [
    `https://picsum.photos/seed/${key}a/800/600`,
    `https://picsum.photos/seed/${key}b/500/500`,
    `https://picsum.photos/seed/${key}c/500/500`
  ];
}

function listingImages(images, seed = Date.now()){
  const picked = Array.isArray(images) ? images.filter(Boolean).slice(0, MAX_UPLOAD_IMAGES) : [];
  return picked.length ? picked : fallbackListingImages(seed);
}

function listingVideos(videos){
  return Array.isArray(videos) ? videos.filter(Boolean).slice(0, MAX_UPLOAD_VIDEOS) : [];
}

function compactIdentity(value){
  return String(value || '').trim().toLowerCase().replace(/\s+/g, '');
}

function isOwnListing(l){
  if(!state.user || !l?.author) return false;
  const u = state.user;
  const a = l.author;
  if(u.email && a.email && compactIdentity(u.email) === compactIdentity(a.email)) return true;
  if(u.phone && a.phone && compactIdentity(u.phone) === compactIdentity(a.phone)) return true;
  return Boolean(u.name && a.name && compactIdentity(u.name) === compactIdentity(a.name));
}

function billingOf(l){
  const b = l.billing || {};
  const fallbackFixed = Math.max(0, (+l.priceTotal || 0) - (+l.priceRoom || 0));
  const waterFee = Math.max(0, +(b.waterFee ?? 0));
  const serviceFee = Math.max(0, +(b.serviceFee ?? 0));
  const parkingFee = Math.max(0, +(b.parkingFee ?? 0));
  const otherFee = Math.max(0, +(b.otherFee ?? 0));
  const knownFixed = waterFee + serviceFee + parkingFee + otherFee;
  return {
    electricRate: Math.max(0, +(b.electricRate ?? 0)),
    waterFee,
    serviceFee,
    parkingFee,
    otherFee,
    fixedTotal: Math.max(0, +(b.fixedTotal ?? (knownFixed || fallbackFixed))),
    note: b.note || ''
  };
}

function billingSummary(l){
  const b = billingOf(l);
  const bits = [];
  if(b.electricRate) bits.push(`điện ${moneyFull(b.electricRate)}/kWh`);
  if(b.waterFee) bits.push(`nước ${money(b.waterFee)}/người`);
  if(b.serviceFee) bits.push(`dịch vụ ${money(b.serviceFee)}`);
  if(b.parkingFee) bits.push(`xe ${money(b.parkingFee)}`);
  return bits.length ? bits.join(' · ') : 'điện nước tính riêng';
}

function contactLine(author = {}){
  if(author.phone) return `SĐT/Zalo ${author.phone}`;
  if(author.email) return author.email;
  return 'Chưa công khai liên hệ';
}

function myListings(){
  return allListings().filter(isOwnListing);
}

function escapeHtml(value){
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[ch]));
}

function safeIdentityKey(value){
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'guest';
}

function reviewKeyForUser(user = state.user){
  return safeIdentityKey(user?.email || user?.phone || user?.name || 'guest');
}

function reviewsOf(l){
  return Array.isArray(l?.reviews) ? l.reviews : [];
}

function ratingStats(l){
  const reviews = reviewsOf(l).filter(r => Number(r.rating) > 0);
  const count = reviews.length;
  const avg = count ? reviews.reduce((sum, r) => sum + Math.max(1, Math.min(5, Number(r.rating) || 0)), 0) / count : 0;
  return { reviews, count, avg };
}

function ratingLabel(value){
  return value ? value.toFixed(1).replace('.', ',') : '0,0';
}

function starsHtml(value){
  const rounded = Math.round(Number(value) || 0);
  return `<span class="review-stars" aria-label="${ratingLabel(value)} sao">${
    [1,2,3,4,5].map(n => `<span class="${n <= rounded ? 'is-on' : ''}">&#9733;</span>`).join('')
  }</span>`;
}

function hasReviewed(l){
  const key = reviewKeyForUser();
  return Boolean(state.user && reviewsOf(l).some(r => safeIdentityKey(r.reviewerKey || r.email || r.name) === key));
}

async function uploadMedia(files, fieldName){
  const form = new FormData();
  files.forEach(file => form.append(fieldName, file));
  const res = await fetch('/api/uploads', { method:'POST', body: form });
  const data = await res.json().catch(() => null);
  if(!res.ok) throw new Error(data?.error || 'Không tải được tệp');
  return (data[fieldName] || data.files || []).map(file => file.url);
}

async function uploadImages(files){
  return uploadMedia(files, 'images');
}

async function uploadVideos(files){
  return uploadMedia(files, 'videos');
}

async function loadBackendData(){
  try{
    const data = await apiRequest('/api/bootstrap');
    state.serverOnline = true;
    state.listings = data.listings || [];
    state.posts = data.posts || [];
    state.comments = {};
    return true;
  }catch(err){
    state.serverOnline = false;
    console.warn('Roomie backend chưa chạy, dùng dữ liệu demo trong trình duyệt.', err);
    return false;
  }
}

async function syncUser(){
  if(!state.serverOnline || !state.user) return;
  try{
    const data = await apiRequest('/api/users/session', { method:'POST', body: state.user });
    state.user = data.user;
    store.set('user', state.user);
  }catch(err){ console.warn('Không đồng bộ được tài khoản demo.', err); }
}

function replacePost(post){
  const i = state.posts.findIndex(p => p.id === post.id);
  if(i >= 0) state.posts.splice(i, 1, post);
  else state.posts.unshift(post);
}

function replaceListing(listing){
  const i = state.listings.findIndex(l => l.id === listing.id);
  if(i >= 0) state.listings.splice(i, 1, listing);
  else state.listings.unshift(listing);
}

async function loadThreads(){
  if(!state.serverOnline || !state.user) return;
  try{
    const data = await apiRequest('/api/chat?user=' + encodeURIComponent(state.user.name));
    state.threads = data.threads || {};
  }catch(err){ console.warn('Không tải được hộp thư.', err); }
}

/* ============ 2. TRẠNG THÁI & BỘ LỌC ============ */
const state = {
  tab:'room',
  roles:new Set(), areas:new Set(), amenities:new Set(),
  traits:new Set(store.get('myTraits', ['sach-se','song-phang','yen-tinh'])),
  baths:new Set(), occupants:new Set(), gender:new Set(),
  priceMode:'total', priceMin:0, priceMax:15000000,
  keyword:'', sort:'match', verifiedOnly:false,
  shown:9,
  feedMode:'ranked',
  serverOnline:false,
  listings:[],
  posts:[],
  lastPostedId:null,
  user: store.get('user', null),
  userPosts: store.get('userPosts', []),
  likes:new Set(store.get('likes', [])),
  comments: store.get('comments', {}),
  threads: store.get('threads', {}),
};

/** Vẽ một nhóm chip lựa chọn */
function renderChips(host, items, set, opts={}){
  host.innerHTML = '';
  items.forEach(it => {
    const id = it.id !== undefined ? it.id : it;
    const label = it.label !== undefined ? it.label : it;
    const b = document.createElement('button');
    b.className = 'chip' + (opts.trait ? ' is-trait' : '') + (set.has(id) ? ' is-on' : '');
    b.textContent = label;
    b.onclick = () => {
      set.has(id) ? set.delete(id) : set.add(id);
      b.classList.toggle('is-on');
      if(opts.trait) store.set('myTraits', [...set]);
      state.shown = 9;
      applyFilters();
    };
    host.appendChild(b);
  });
}

function buildFilters(){
  renderChips($('#fRole'), ROLES, state.roles);
  renderChips($('#fArea'), AREAS, state.areas);
  renderChips($('#fAmen'), AMENITIES, state.amenities);
  renderChips($('#fTrait'), TRAITS, state.traits, {trait:true});
  renderChips($('#fBath'), BATHS, state.baths);
  renderChips($('#fOccupants'), OCCUPANTS, state.occupants);
  renderChips($('#fGender'), GENDERS, state.gender);

  $('#fKeyword').oninput = e => { state.keyword = e.target.value.toLowerCase(); state.shown = 9; applyFilters(); };
  $('#fSort').onchange   = e => { state.sort = e.target.value; applyFilters(); };
  $('#fVerified').onchange = e => { state.verifiedOnly = e.target.checked; applyFilters(); };

  $$('#fPriceMode .seg-btn').forEach(b => b.onclick = () => {
    $$('#fPriceMode .seg-btn').forEach(x => x.classList.remove('is-active'));
    b.classList.add('is-active');
    state.priceMode = b.dataset.mode;
    applyFilters();
  });

  const min = $('#fPriceMin'), max = $('#fPriceMax');
  const syncPrice = () => {
    let a = +min.value, b = +max.value;
    if(a > b){ [a, b] = [b, a]; }
    state.priceMin = a; state.priceMax = b;
    $('#fPriceOut').textContent = money(a) + ' – ' + (b >= 15000000 ? '15tr+' : money(b));
    state.shown = 9;
    applyFilters();
  };
  min.oninput = max.oninput = syncPrice;
  syncPrice();

  $('#btnResetFilter').onclick = $('#btnEmptyReset').onclick = resetFilters;

  $$('#mainTabs .tab').forEach(t => t.onclick = () => {
    $$('#mainTabs .tab').forEach(x => x.classList.remove('is-active'));
    t.classList.add('is-active');
    state.tab = t.dataset.tab; state.shown = 9;
    applyFilters();
  });

  $('#btnFilterToggle').onclick = () => $('#filterPanel').classList.toggle('is-open');
}

function resetFilters(){
  [state.roles, state.areas, state.amenities, state.baths, state.occupants, state.gender].forEach(s => s.clear());
  state.keyword = ''; $('#fKeyword').value = '';
  state.verifiedOnly = false; $('#fVerified').checked = false;
  $('#fPriceMin').value = 0; $('#fPriceMax').value = 15000000;
  state.priceMin = 0; state.priceMax = 15000000;
  $('#fPriceOut').textContent = '0 – 15tr+';
  state.shown = 9;
  buildFilters();
  toast('Đã xoá bộ lọc');
}

function clearListingFilters(){
  [state.roles, state.areas, state.amenities, state.baths, state.occupants, state.gender].forEach(s => s.clear());
  state.keyword = '';
  state.verifiedOnly = false;
  state.priceMode = 'total';
  state.priceMin = 0;
  state.priceMax = 15000000;
  state.shown = 9;

  if($('#fKeyword')) $('#fKeyword').value = '';
  if($('#fVerified')) $('#fVerified').checked = false;
  if($('#fPriceMin')) $('#fPriceMin').value = 0;
  if($('#fPriceMax')) $('#fPriceMax').value = 15000000;
  if($('#fPriceOut')) $('#fPriceOut').textContent = '0 – 15tr+';
  $$('#fPriceMode .seg-btn').forEach(b => b.classList.toggle('is-active', b.dataset.mode === 'total'));
}

function showPostedListing(item){
  state.lastPostedId = item.id;
  state.tab = item.type;
  state.sort = 'new';
  clearListingFilters();

  if($('#fSort')) $('#fSort').value = 'new';
  $$('#mainTabs .tab').forEach(t => t.classList.toggle('is-active', t.dataset.tab === item.type));
  buildFilters();
  applyFilters();

  document.getElementById('tim-kiem').scrollIntoView({ behavior:'smooth', block:'start' });
  requestAnimationFrame(() => {
    const card = $(`.card[data-id="${item.id}"]`);
    if(card){
      card.classList.add('is-new-post');
      setTimeout(() => card.scrollIntoView({ behavior:'smooth', block:'center' }), 120);
    }
  });
}

/* ============ 3. TÍNH ĐỘ HỢP GU ============
   Công thức: 70% trùng tính cách + 15% vừa túi tiền + 15% đúng khu vực.
   Muốn coi trọng tính cách hơn nữa thì tăng số 0.7 lên. */
function matchScore(l){
  const want = [...state.traits];
  let traitFit = 0.55;
  if(want.length){
    const hit = want.filter(t => l.traits.includes(t)).length;
    traitFit = hit / want.length;
  }
  const price = state.priceMode === 'total' ? l.priceTotal : l.priceRoom;
  const priceFit = (price >= state.priceMin && price <= state.priceMax) ? 1
                 : Math.max(0, 1 - Math.abs(price - state.priceMax) / 6000000);
  const areaFit = state.areas.size === 0 ? 0.8 : (state.areas.has(l.area) ? 1 : 0.2);
  const raw = 0.7 * traitFit + 0.15 * priceFit + 0.15 * areaFit;
  return Math.max(38, Math.min(99, Math.round(raw * 100)));
}

/** Vì sao tin này hợp / không hợp — dùng trong ô chi tiết */
function matchReason(l){
  const want = [...state.traits];
  const hit = want.filter(t => l.traits.includes(t)).map(t => labelOf(TRAITS, t));
  const miss = want.filter(t => !l.traits.includes(t)).map(t => labelOf(TRAITS, t));
  let s = hit.length ? 'Trùng: ' + hit.join(', ') + '.' : 'Chưa có tiêu chí tính cách nào trùng.';
  if(miss.length) s += ' Chưa rõ: ' + miss.join(', ') + '.';
  return s;
}

/* ============ 4. HIỂN THỊ THẺ TIN ============ */
function allListings(){
  return state.serverOnline ? state.listings : [...state.userPosts, ...LISTINGS];
}

function filtered(){
  return allListings().filter(l => {
    if(l.type !== state.tab) return false;
    if(state.verifiedOnly && l.author.trust < 3) return false;
    if(state.areas.size && !state.areas.has(l.area)) return false;
    if(state.baths.size && !state.baths.has(l.bath)) return false;
    if(state.occupants.size && !state.occupants.has(l.occupants >= 4 ? 4 : l.occupants)) return false;
    if(state.gender.size && !state.gender.has(l.gender) && !state.gender.has('any')) return false;
    if(state.amenities.size && ![...state.amenities].every(a => l.amenities.includes(a))) return false;
    const price = state.priceMode === 'total' ? l.priceTotal : l.priceRoom;
    if(price < state.priceMin || price > state.priceMax) return false;
    if(state.keyword){
      const hay = (l.title + ' ' + l.desc + ' ' + l.area + ' ' + l.school).toLowerCase();
      if(!hay.includes(state.keyword)) return false;
    }
    return true;
  });
}

function sortList(arr){
  const s = state.sort;
  return arr.sort((a, b) => {
    if(s === 'match')      return matchScore(b) - matchScore(a);
    if(s === 'new')        return a.daysAgo - b.daysAgo;
    if(s === 'price-asc')  return a.priceTotal - b.priceTotal;
    if(s === 'price-desc') return b.priceTotal - a.priceTotal;
    if(s === 'trust')      return (b.author.trust * 100 + b.author.responseRate)
                                - (a.author.trust * 100 + a.author.responseRate);
    if(s === 'hot')        return (b.stats.likes + b.stats.comments * 3 + b.stats.messages * 5)
                                - (a.stats.likes + a.stats.comments * 3 + a.stats.messages * 5);
    return 0;
  });
}

function badgeFor(t){
  if(t >= 3) return '<span class="badge badge-verified">Đã xác minh CCCD</span>';
  if(t === 2) return '<span class="badge badge-phone">Đã xác minh SĐT</span>';
  return '<span class="badge badge-new">Tài khoản mới</span>';
}

function cardHtml(l){
  const m = matchScore(l);
  const typeLabel = { room:'Cho thuê', roommate:'Tìm ghép', pass:'Pass gấp' }[l.type];
  const images = listingImages(l.images, l.id);
  const videos = listingVideos(l.videos);
  const own = isOwnListing(l);
  const rating = ratingStats(l);
  const tags = [
    labelOf(BATHS, l.bath),
    l.size + 'm²',
    ...l.amenities.slice(0, 2).map(a => labelOf(AMENITIES, a))
  ].map(t => `<span class="tag">${t}</span>`).join('');
  const traitTags = l.traits.slice(0, 2).map(t => `<span class="tag tag-trait">${labelOf(TRAITS, t)}</span>`).join('');
  return `<article class="card${state.lastPostedId === l.id ? ' is-new-post' : ''}" data-id="${l.id}" tabindex="0">
    <div class="card-media">
      <img src="${images[0]}" alt="Ảnh phòng tại ${l.area}" loading="lazy">
      <span class="card-match" style="--pct:${m}"><b>${m}%</b><small>hợp gu</small></span>
      <span class="card-type${own ? ' is-mine' : ''}">${own ? 'Tin của bạn' : typeLabel}</span>
      ${videos.length ? '<span class="card-video">Có video</span>' : ''}
    </div>
    <div class="card-body">
      <p class="card-area">${l.area} · ${timeAgo(l.daysAgo)}</p>
      <h3>${l.title}</h3>
      <div class="card-price">
        <span class="price-main">${money(l.priceRoom)}<small style="font-size:12px">/tháng</small></span>
        <span class="price-sub">${billingSummary(l)}</span>
      </div>
      <div class="card-rating">
        ${rating.count ? `${starsHtml(rating.avg)}<span><b>${ratingLabel(rating.avg)}</b> · ${rating.count} đánh giá</span>` : '<span>Chưa có đánh giá</span>'}
      </div>
      <div class="card-tags">${tags}${traitTags}</div>
    </div>
    <div class="card-foot">
      <div class="avatar">${initials(l.author.name)}</div>
      <div class="card-user"><b>${l.author.name}</b><span>${own ? 'Bạn là người đăng tin này' : contactLine(l.author)}</span></div>
      ${badgeFor(l.author.trust)}
    </div>
  </article>`;
}

function applyFilters(){
  const list = sortList(filtered());
  const grid = $('#cardGrid');
  const slice = list.slice(0, state.shown);
  grid.innerHTML = slice.map(cardHtml).join('');
  $('#emptyState').hidden = list.length > 0;
  $('#resultCount').innerHTML = `<b>${list.length}</b> tin khớp bộ lọc · đang xem ${slice.length}`;
  $('#btnMore').hidden = list.length <= state.shown;
  $$('.card', grid).forEach(c => {
    c.onclick = () => openDetail(c.dataset.id);
    c.onkeydown = e => { if(e.key === 'Enter') openDetail(c.dataset.id); };
  });
  renderActiveFilters();
  $('#qmCount').textContent = list.length;
  $('#heroCount').textContent = allListings().length;
  revealElements($$('.card', grid));
}

function renderActiveFilters(){
  const host = $('#activeFilters');
  const pills = [];
  const add = (txt, fn) => pills.push({txt, fn});
  state.areas.forEach(a => add(a, () => state.areas.delete(a)));
  state.amenities.forEach(a => add(labelOf(AMENITIES, a), () => state.amenities.delete(a)));
  state.traits.forEach(t => add(labelOf(TRAITS, t), () => state.traits.delete(t)));
  state.baths.forEach(b => add(labelOf(BATHS, b), () => state.baths.delete(b)));
  state.occupants.forEach(o => add(o + ' người', () => state.occupants.delete(o)));
  host.innerHTML = '';
  pills.forEach(p => {
    const el = document.createElement('span');
    el.className = 'pill';
    el.innerHTML = `${p.txt} <button aria-label="Bỏ lọc ${p.txt}">&times;</button>`;
    el.querySelector('button').onclick = () => { p.fn(); buildFilters(); applyFilters(); };
    host.appendChild(el);
  });
}

function reviewSectionHtml(l, own){
  const stats = ratingStats(l);
  const verified = state.user && state.user.level >= 2;
  const myKey = reviewKeyForUser();
  const mine = state.user ? stats.reviews.find(r => safeIdentityKey(r.reviewerKey || r.email || r.name) === myKey) : null;
  const rows = stats.reviews.slice(0, 6).map(r => `
    <div class="review-item">
      <div class="review-item-head">
        <b>${escapeHtml(r.name || 'Người dùng Roomie')}</b>
        <span>${Number(r.verified) >= 3 ? 'Đã xác minh CCCD' : 'Đã xác minh SĐT'}</span>
      </div>
      ${starsHtml(r.rating)}
      <p>${escapeHtml(r.text || 'Người dùng đã chấm điểm bài đăng này.')}</p>
    </div>
  `).join('');
  const formHtml = own ? `
    <div class="review-lock">Bạn không thể đánh giá tin do chính mình đăng.</div>
  ` : verified ? `
    <form class="review-form" id="reviewForm">
      <div class="review-form-row">
        <label for="reviewRating">Điểm</label>
        <select class="input select" id="reviewRating" name="reviewRating">
          ${[5,4,3,2,1].map(n => `<option value="${n}" ${Number(mine?.rating || 5) === n ? 'selected' : ''}>${n} sao</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="reviewText">Nhận xét sau khi đã trao đổi/xem phòng</label>
        <textarea class="input" id="reviewText" rows="3" maxlength="700" placeholder="Ví dụ: ảnh đúng thực tế, chi phí nói rõ, chủ phản hồi nhanh...">${escapeHtml(mine?.text || '')}</textarea>
      </div>
      <button class="btn btn-solid" type="submit">${mine ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}</button>
    </form>
  ` : `
    <div class="review-lock">
      Chỉ tài khoản đã xác minh mới được đánh giá bài đăng.
      <button class="btn btn-solid" id="btnReviewLogin" type="button">Đăng nhập để đánh giá</button>
    </div>
  `;

  return `<section class="review-box">
    <div class="review-summary">
      <div>
        <span>Đánh giá bài đăng</span>
        <b>${stats.count ? ratingLabel(stats.avg) : '0,0'}</b>
      </div>
      <div>
        ${starsHtml(stats.avg)}
        <p>${stats.count ? `${stats.count} đánh giá từ tài khoản đã xác minh` : 'Chưa có đánh giá nào cho tin này'}</p>
      </div>
    </div>
    <div class="review-list">${rows || '<p class="review-empty">Khi có người xem phòng hoặc trao đổi thật, đánh giá sẽ hiện ở đây.</p>'}</div>
    ${formHtml}
  </section>`;
}

function upsertLocalReview(l, rating, text){
  l.reviews = reviewsOf(l);
  const key = reviewKeyForUser();
  const review = {
    id: 'RV' + Date.now(),
    reviewerKey: key,
    name: state.user.name,
    verified: state.user.level,
    rating,
    text: text.replace(/[<>]/g, ''),
    createdAt: new Date().toISOString()
  };
  const existingIndex = l.reviews.findIndex(r => safeIdentityKey(r.reviewerKey || r.email || r.name) === key);
  if(existingIndex >= 0){
    l.reviews[existingIndex] = {
      ...l.reviews[existingIndex],
      ...review,
      id: l.reviews[existingIndex].id,
      createdAt: l.reviews[existingIndex].createdAt,
      updatedAt: new Date().toISOString()
    };
  }else{
    l.reviews.unshift(review);
  }
  l.stats = { ...(l.stats || {}), reviews: l.reviews.length };
  if(!state.serverOnline) store.set('userPosts', state.userPosts);
}

async function submitReview(listingId){
  const l = allListings().find(x => x.id === listingId);
  if(!l) return;
  if(isOwnListing(l)){ toast('Bạn không thể đánh giá tin của chính mình.'); return; }
  if(!state.user || state.user.level < 2){
    requireAuth(2, () => openDetail(listingId));
    return;
  }
  const rating = Math.max(1, Math.min(5, +$('#reviewRating').value || 5));
  const text = $('#reviewText').value.trim();
  if(!text){ toast('Viết vài dòng nhận xét để đánh giá có ích hơn nhé.'); return; }

  const btn = $('#reviewForm button[type="submit"]');
  const oldLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try{
    if(state.serverOnline){
      const data = await apiRequest(`/api/listings/${encodeURIComponent(listingId)}/reviews`, {
        method:'POST',
        body:{ rating, text, user:state.user }
      });
      replaceListing(data.listing);
    }else{
      upsertLocalReview(l, rating, text);
    }
    applyFilters();
    openDetail(listingId);
    toast('Đã lưu đánh giá của bạn.');
  }catch(err){
    console.warn('Không lưu được đánh giá.', err);
    btn.disabled = false;
    btn.textContent = oldLabel;
    toast(err.message.includes('own') ? 'Bạn không thể đánh giá tin của chính mình.' : 'Chưa lưu được đánh giá, thử lại giúp mình nhé.');
  }
}

/* --- Ô chi tiết tin --- */
function openDetail(id){
  const l = allListings().find(x => x.id === id);
  if(!l) return;
  const m = matchScore(l);
  const images = listingImages(l.images, l.id);
  const sideImages = images.slice(1, 5);
  const videos = listingVideos(l.videos);
  const own = isOwnListing(l);
  const billing = billingOf(l);
  $('#detailBody').innerHTML = `
    <p class="card-area">${l.area} · ${timeAgo(l.daysAgo)} · ${l.stats.views} lượt xem</p>
    <h3 id="detailTitle">${l.title}</h3>
    <div class="detail-hero${sideImages.length ? '' : ' is-single'}">
      <img src="${images[0]}" alt="Ảnh chính của phòng">
      ${sideImages.length ? `<div class="detail-side" data-count="${sideImages.length}">
        ${sideImages.map((src, i) => `<img src="${src}" alt="Ảnh phụ ${i + 1}">`).join('')}
      </div>` : ''}
    </div>
    ${videos.length ? `<div class="detail-video">
      ${videos.map((src, i) => `<video src="${src}" controls preload="metadata" aria-label="Video phòng ${i + 1}"></video>`).join('')}
    </div>` : ''}
    ${l.photoCredit ? `<p class="photo-credit">${l.photoCredit}</p>` : ''}
    ${l.sourceNote ? `<p class="source-note">${l.sourceNote}</p>` : ''}
    <div class="detail-price">
      <div><span>Tiền phòng</span><b>${moneyFull(l.priceRoom)}</b></div>
      <div><span>Phí cố định dự kiến</span><b>${moneyFull(billing.fixedTotal)}</b></div>
      <div><span>Tổng dự kiến</span><b>${moneyFull(l.priceRoom + billing.fixedTotal)}</b></div>
      <div><span>Độ hợp gu</span><b>${m}%</b></div>
    </div>
    <div class="billing-box">
      <h4>Cách tính chi phí</h4>
      <div class="billing-grid">
        <div><span>Điện</span><b>${billing.electricRate ? `${moneyFull(billing.electricRate)}/kWh` : 'Hỏi khi xem phòng'}</b></div>
        <div><span>Nước</span><b>${billing.waterFee ? `${moneyFull(billing.waterFee)}/người/tháng` : 'Tính riêng'}</b></div>
        <div><span>Dịch vụ</span><b>${billing.serviceFee ? `${moneyFull(billing.serviceFee)}/tháng` : 'Không khai báo'}</b></div>
        <div><span>Gửi xe</span><b>${billing.parkingFee ? `${moneyFull(billing.parkingFee)}/tháng` : 'Hỏi chủ phòng'}</b></div>
      </div>
      ${billing.otherFee ? `<p>Phí khác dự kiến: <b>${moneyFull(billing.otherFee)}</b>/tháng.</p>` : ''}
      ${billing.note ? `<p>${billing.note}</p>` : ''}
    </div>
    <p>${l.desc}</p>
    <div class="spec-grid">
      <div class="spec"><span>Diện tích</span><b>${l.size} m²</b></div>
      <div class="spec"><span>Vệ sinh</span><b>${labelOf(BATHS, l.bath)}</b></div>
      <div class="spec"><span>Số người ở</span><b>${l.occupants} người</b></div>
      <div class="spec"><span>Giới tính</span><b>${labelOf(GENDERS, l.gender)}</b></div>
      <div class="spec"><span>Gần trường</span><b>${l.school}</b></div>
    </div>
    <h4 style="margin:18px 0 8px">Nội thất có sẵn</h4>
    <div class="card-tags">${l.amenities.map(a => `<span class="tag">${labelOf(AMENITIES, a)}</span>`).join('') || '<span class="tag">Chưa khai báo</span>'}</div>
    <h4 style="margin:18px 0 8px">Tính cách người ở ghép</h4>
    <div class="card-tags">${l.traits.map(t => `<span class="tag tag-trait">${labelOf(TRAITS, t)}</span>`).join('')}</div>
    <p class="hint" style="margin-top:8px">${matchReason(l)}</p>
    <div class="owner-box">
      <div class="avatar">${initials(l.author.name)}</div>
      <div class="owner-info">
        <b>${l.author.name}</b>
        <span>${own ? 'Đây là tin bạn đã đăng' : contactLine(l.author)}</span>
      </div>
      ${badgeFor(l.author.trust)}
      <button class="btn btn-solid" id="btnMsgOwner">${own ? 'Xem tin của tôi' : 'Mở liên hệ'}</button>
      <button class="btn btn-ghost" id="btnShowPhone">${own ? 'Không tự chat' : 'Xem liên hệ'}</button>
    </div>
    ${reviewSectionHtml(l, own)}
    <div class="safety-strip">
      <strong>Trước khi chuyển tiền:</strong> đi xem phòng tận nơi, chụp lại công tơ điện và hiện trạng tường sàn, và yêu cầu hợp đồng có ghi rõ mọi khoản phí. Roomie không giữ tiền hộ và không bao giờ nhắn tin xin chuyển khoản.
      <button class="link-btn" style="display:block;margin-top:8px" id="btnReport">Báo cáo tin này</button>
    </div>`;
  $('#detailOverlay').hidden = false;
  $('#btnMsgOwner').onclick = () => {
    if(own){
      $('#detailOverlay').hidden = true;
      openAuth(2);
      return;
    }
    requireAuth(2, () => { $('#detailOverlay').hidden = true; openThread(l.author.name, l.title, l.author); });
  };
  $('#btnShowPhone').onclick = e => {
    if(own){
      toast('Đây là tin của bạn nên web không mở chat/liên hệ với chính mình.');
      return;
    }
    requireAuth(1, () => {
      e.target.textContent = l.author.phone || l.author.email || 'Chưa có liên hệ công khai';
      e.target.disabled = true;
    });
  };
  $('#reviewForm')?.addEventListener('submit', e => {
    e.preventDefault();
    submitReview(l.id);
  });
  $('#btnReviewLogin')?.addEventListener('click', () => {
    $('#detailOverlay').hidden = true;
    requireAuth(2, () => openDetail(l.id));
  });
  $('#btnReport').onclick = async () => {
    if(state.serverOnline){
      try{
        await apiRequest('/api/reports', {
          method:'POST',
          body:{ listingId:l.id, reporter:state.user?.name, reason:'Người dùng báo cáo tin đáng ngờ' }
        });
      }catch(err){ console.warn('Không gửi được báo cáo lên backend.', err); }
    }
    $('#detailOverlay').hidden = true;
    toast('Đã gửi báo cáo. Đội kiểm duyệt sẽ xem trong 24 giờ.');
  };
}

/* ============ 5. BẢNG TIN & THUẬT TOÁN XẾP HẠNG ============
   Điểm phân phối = 30% tỉ lệ tương tác + 25% độ mới + 20% uy tín người đăng
                  + 15% tỉ lệ nhắn tin + 10% chiều sâu bình luận.
   Cùng một lượt xem, bài khiến người ta NHẮN TIN được cộng điểm nhiều nhất,
   vì nhắn tin mới là hành động dẫn tới thuê được phòng. */
function rankScore(p){
  const engagement = (p.likes + p.comments.length * 3) / Math.max(p.views, 1);
  const freshness  = Math.exp(-p.daysAgo / 5);
  const trust      = p.trust / 3;
  const msgRate    = p.msgs / Math.max(p.views, 1) * 20;
  const depth      = Math.min(p.comments.length / 5, 1);
  const total = 0.30 * Math.min(engagement * 8, 1) + 0.25 * freshness + 0.20 * trust
              + 0.15 * Math.min(msgRate, 1) + 0.10 * depth;
  return { total: Math.round(total * 100), engagement, freshness, trust, msgRate, depth };
}

function feedPosts(){
  const arr = [...(state.serverOnline ? state.posts : POSTS)];
  if(state.feedMode === 'new')  return arr.sort((a, b) => a.daysAgo - b.daysAgo);
  if(state.feedMode === 'hot')  return arr.sort((a, b) => (b.likes + b.comments.length * 3) - (a.likes + a.comments.length * 3));
  return arr.sort((a, b) => rankScore(b).total - rankScore(a).total);
}

function renderFeed(){
  const host = $('#feedList');
  host.innerHTML = feedPosts().map(p => {
    const r = rankScore(p);
    const extra = state.comments[p.id] || [];
    const cmts = [...p.comments, ...extra];
    const liked = state.likes.has(p.id);
    return `<article class="post" data-id="${p.id}">
      <header class="post-head">
        <div class="avatar">${initials(p.author)}</div>
        <div class="post-meta"><b>${p.author}</b><span>${timeAgo(p.daysAgo)} · ${p.views.toLocaleString('vi-VN')} lượt xem · ${badgeFor(p.trust).replace(/<[^>]+>/g, '')}</span></div>
        <button class="rank-btn" data-rank="${p.id}">Điểm ${r.total}</button>
      </header>
      <p class="post-body">${p.body}</p>
      <div class="rank-explain" data-explain="${p.id}" hidden>Vì sao bài này ở vị trí đó:
tương tác  ${(r.engagement * 100).toFixed(1)}% → ${(0.30 * Math.min(r.engagement * 8, 1) * 100).toFixed(0)}/30 điểm
độ mới     ${p.daysAgo} ngày   → ${(0.25 * r.freshness * 100).toFixed(0)}/25 điểm
uy tín     lớp ${p.trust}/3    → ${(0.20 * r.trust * 100).toFixed(0)}/20 điểm
nhắn tin   ${p.msgs} lượt      → ${(0.15 * Math.min(r.msgRate, 1) * 100).toFixed(0)}/15 điểm
bình luận  ${cmts.length} bình luận → ${(0.10 * r.depth * 100).toFixed(0)}/10 điểm</div>
      <div class="post-actions">
        <button class="act ${liked ? 'is-on' : ''}" data-like="${p.id}">♥ ${p.likes + (liked ? 1 : 0)} thích</button>
        <button class="act" data-cmt="${p.id}">💬 ${cmts.length} bình luận</button>
        <button class="act" data-msg="${p.author}">✉ Nhắn riêng</button>
        <button class="act" data-share="${p.id}">↗ Chia sẻ</button>
      </div>
      <div class="comments" data-cmts="${p.id}" hidden>
        ${cmts.map(c => `<div class="cmt"><div class="avatar">${initials(c.name)}</div><div class="cmt-bubble"><b>${c.name}</b>${c.text}</div></div>`).join('')}
        <form class="cmt-form" data-form="${p.id}">
          <input class="input" placeholder="Viết bình luận…" required>
          <button class="btn btn-solid" type="submit">Gửi</button>
        </form>
      </div>
    </article>`;
  }).join('');
  revealElements($$('.post', host));

  $$('[data-rank]').forEach(b => b.onclick = () => {
    const box = $(`[data-explain="${b.dataset.rank}"]`);
    box.hidden = !box.hidden;
  });
  $$('[data-like]').forEach(b => b.onclick = () => requireAuth(1, async () => {
    const id = b.dataset.like;
    const liked = !state.likes.has(id);
    if(state.serverOnline){
      try{
        const data = await apiRequest(`/api/posts/${id}/like`, { method:'POST', body:{ liked } });
        replacePost(data.post);
      }catch(err){
        console.warn('Không đồng bộ được lượt thích.', err);
      }
    }
    liked ? state.likes.add(id) : state.likes.delete(id);
    store.set('likes', [...state.likes]);
    renderFeed();
  }));
  $$('[data-cmt]').forEach(b => b.onclick = () => {
    const box = $(`[data-cmts="${b.dataset.cmt}"]`);
    box.hidden = !box.hidden;
  });
  $$('[data-msg]').forEach(b => b.onclick = () => requireAuth(2, () => openThread(b.dataset.msg, 'Bài trên bảng tin')));
  $$('[data-share]').forEach(b => b.onclick = () => toast('Đã chép liên kết bài viết'));
  $$('[data-form]').forEach(f => f.onsubmit = e => {
    e.preventDefault();
    requireAuth(1, async () => {
      const id = f.dataset.form;
      const txt = f.querySelector('input').value.trim();
      if(!txt) return;
      if(state.serverOnline){
        try{
          const data = await apiRequest(`/api/posts/${id}/comments`, {
            method:'POST',
            body:{ name:state.user.name, text:txt }
          });
          replacePost(data.post);
        }catch(err){
          console.warn('Không đồng bộ được bình luận.', err);
        }
      }else{
        state.comments[id] = [...(state.comments[id] || []), {name: state.user.name, text: txt}];
        store.set('comments', state.comments);
      }
      renderFeed();
      $(`[data-cmts="${id}"]`).hidden = false;
      toast('Đã đăng bình luận');
    });
  });
}

/* ============ 6. TÀI KHOẢN & XÁC THỰC ============
   Lớp 1 = email, lớp 2 = số điện thoại, lớp 3 = CCCD.
   requireAuth(n, fn) sẽ chặn hành động nếu người dùng chưa đủ lớp n. */
function requireAuth(level, fn){
  if(state.user && state.user.level >= level) return fn();
  openAuth(level, fn);
}

let pendingAction = null;
function openAuth(needLevel = 1, after = null){
  pendingAction = after;
  const u = state.user;
  const mine = u ? myListings() : [];
  $('#authBody').innerHTML = u ? `
    <div class="auth-box">
      <h3 id="authTitle">Tài khoản của bạn</h3>
      <p class="modal-sub">Bạn đang đăng nhập bằng tài khoản demo. Không cần xác minh thêm.</p>
      <div class="account-summary">
        <div class="avatar">${initials(u.name)}</div>
        <div><b>${u.name}</b><span>${u.email || u.phone || 'Chưa thêm liên hệ'}</span></div>
      </div>
      <div class="my-listings">
        <div class="my-listings-head">
          <b>Tin của tôi</b>
          <span>${mine.length} tin</span>
        </div>
        ${mine.length ? mine.map(l => `<button class="my-listing-row" type="button" data-my-listing="${l.id}">
          <span>${l.title}</span>
          <small>${l.area} · ${money(l.priceRoom)}/tháng</small>
        </button>`).join('') : '<p class="hint">Bạn chưa có tin nào. Bấm “Đăng tin” để tạo tin đầu tiên.</p>'}
      </div>
      <button class="btn btn-solid btn-block" id="btnAuthContinue">Tiếp tục</button>
      <button class="btn btn-ghost btn-block" id="btnLogout">Đăng xuất</button>
    </div>` : `
    <div class="auth-box">
      <h3 id="authTitle">Roomie.vn</h3>
      <p class="modal-sub">Đăng nhập hoặc đăng kí để đăng tin, bình luận và nhắn với người đăng.</p>
      <div class="auth-tabs">
        <button class="auth-tab is-active" data-auth-tab="login">Đăng nhập</button>
        <button class="auth-tab" data-auth-tab="register">Đăng kí</button>
      </div>
      <form class="auth-panel" id="loginForm">
        <div class="field">
          <label for="loginContact">Email hoặc số điện thoại</label>
          <input class="input" id="loginContact" placeholder="ban@email.com hoặc 09xx xxx xxx" required>
        </div>
        <div class="field">
          <label for="loginName">Tên hiển thị</label>
          <input class="input" id="loginName" placeholder="Nguyễn Văn A">
        </div>
        <button class="btn btn-solid btn-block" type="submit">Đăng nhập</button>
      </form>
      <form class="auth-panel" id="registerForm" hidden>
        <div class="field">
          <label for="rName">Họ và tên</label>
          <input class="input" id="rName" placeholder="Nguyễn Văn A" required>
        </div>
        <div class="field">
          <label for="rEmail">Email</label>
          <input class="input" id="rEmail" type="email" placeholder="ban@email.com" required>
        </div>
        <div class="field">
          <label for="rPhone">Số điện thoại</label>
          <input class="input" id="rPhone" placeholder="09xx xxx xxx">
        </div>
        <button class="btn btn-solid btn-block" type="submit">Tạo tài khoản</button>
      </form>
      <p class="hint auth-help">Bản MVP chỉ lấy thông tin tài khoản, chưa gửi OTP hay xác minh CCCD.</p>
    </div>`;
  $('#authOverlay').hidden = false;

  const finishAuth = async (user, message) => {
    state.user = { ...user, level: Math.max(needLevel, 2) };
    store.set('user', state.user);
    await syncUser();
    await loadThreads();
    $('#authOverlay').hidden = true;
    updateAuthUi();
    toast(message + ' — chào ' + state.user.name.split(' ').pop() + '!');
    if(pendingAction){ const f = pendingAction; pendingAction = null; f(); }
  };

  $('#btnAuthContinue')?.addEventListener('click', () => finishAuth(state.user, 'Đã sẵn sàng'));
  $$('[data-my-listing]').forEach(row => row.addEventListener('click', () => {
    const item = allListings().find(l => l.id === row.dataset.myListing);
    $('#authOverlay').hidden = true;
    if(item){
      showPostedListing(item);
      setTimeout(() => openDetail(item.id), 250);
    }
  }));
  $('#btnLogout')?.addEventListener('click', () => {
    state.user = null;
    state.threads = {};
    store.set('user', null);
    store.set('threads', {});
    $('#authOverlay').hidden = true;
    updateAuthUi();
    toast('Đã đăng xuất');
  });

  $$('[data-auth-tab]').forEach(tab => tab.onclick = () => {
    $$('[data-auth-tab]').forEach(x => x.classList.remove('is-active'));
    tab.classList.add('is-active');
    $('#loginForm').hidden = tab.dataset.authTab !== 'login';
    $('#registerForm').hidden = tab.dataset.authTab !== 'register';
  });

  $('#loginForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const contact = $('#loginContact').value.trim();
    const name = $('#loginName').value.trim() || contact.split('@')[0] || 'Người dùng Roomie';
    finishAuth({
      name,
      email: contact.includes('@') ? contact : '',
      phone: contact.includes('@') ? '' : contact
    }, 'Đã đăng nhập');
  });

  $('#registerForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#rName').value.trim();
    const email = $('#rEmail').value.trim();
    const phone = $('#rPhone').value.trim();
    if(!name || !email){ toast('Điền họ tên và email trước đã nhé'); return; }
    finishAuth({ name, email, phone }, 'Đã tạo tài khoản');
  });
}

function updateAuthUi(){
  const b = $('#btnLogin');
  if(state.user){ b.textContent = state.user.name.split(' ').pop(); }
  else { b.textContent = 'Đăng nhập'; }
}

/* ============ 7. ĐĂNG TIN ============ */
function openPost(){
  $('#postBody').innerHTML = `
    <h3 id="postTitle">Đăng tin mới</h3>
    <p class="modal-sub">Khai đủ chi phí thì tin của bạn được ưu tiên hiển thị. Tin giấu giá sẽ bị đẩy xuống cuối.</p>
    <div class="form-grid">
      <div class="field"><label for="pTitle">Tiêu đề</label><input class="input" id="pTitle" placeholder="Phòng khép kín 22m² ngõ ô tô tránh, Cầu Giấy"></div>
      <div class="form-row">
        <div class="field"><label for="pType">Loại tin</label><select class="input select" id="pType"><option value="room">Cho thuê phòng</option><option value="roommate">Tìm người ở ghép</option><option value="pass">Pass lại phòng</option></select></div>
        <div class="field"><label for="pArea">Khu vực</label><select class="input select" id="pArea">${AREAS.map(a => `<option>${a}</option>`).join('')}</select></div>
      </div>
      <div class="form-row">
        <div class="field"><label for="pRoom">Tiền phòng (đ/tháng)</label><input class="input" id="pRoom" type="number" value="3000000"></div>
        <div class="field"><label for="pElectric">Tiền điện (đ/kWh)</label><input class="input" id="pElectric" type="number" value="3800"></div>
      </div>
      <div class="form-row">
        <div class="field"><label for="pWater">Tiền nước (đ/người/tháng)</label><input class="input" id="pWater" type="number" value="80000"></div>
        <div class="field"><label for="pService">Phí dịch vụ chung (đ/tháng)</label><input class="input" id="pService" type="number" value="150000"></div>
      </div>
      <div class="form-row">
        <div class="field"><label for="pParking">Gửi xe (đ/tháng)</label><input class="input" id="pParking" type="number" value="100000"></div>
        <div class="field"><label for="pOtherFee">Phí khác dự kiến (đ/tháng)</label><input class="input" id="pOtherFee" type="number" value="0"></div>
      </div>
      <p class="fee-preview" id="pFeePreview">Tổng dự kiến: 3,33tr/tháng, chưa gồm điện theo công tơ.</p>
      <div class="form-row">
        <div class="field"><label for="pSize">Diện tích (m²)</label><input class="input" id="pSize" type="number" value="22"></div>
        <div class="field"><label for="pBath">Vệ sinh</label><select class="input select" id="pBath"><option value="vskk">Khép kín</option><option value="vsc">Chung</option></select></div>
      </div>
      <div class="field"><label>Nội thất có sẵn</label><div class="chips" id="pAmen"></div></div>
      <div class="field"><label>Tính cách bạn mong muốn ở người ghép</label><div class="chips" id="pTrait"></div></div>
      <div class="field">
        <label for="pImages">Ảnh phòng</label>
        <label class="upload-box" id="pImageDrop" for="pImages">
          <strong>Chọn hoặc kéo thả ảnh từ thiết bị</strong>
          <span>Chọn thêm nhiều lần không mất ảnh cũ · tối đa 5 ảnh · mỗi ảnh dưới 4MB</span>
        </label>
        <input class="sr-only" id="pImages" type="file" accept="image/*" multiple>
        <div class="upload-preview" id="pImagePreview"></div>
      </div>
      <div class="field">
        <label for="pVideos">Video phòng</label>
        <label class="upload-box upload-box-video" id="pVideoDrop" for="pVideos">
          <strong>Chọn hoặc kéo thả 1 video</strong>
          <span>MP4, WEBM hoặc MOV · tối đa 1 video · dưới 40MB</span>
        </label>
        <input class="sr-only" id="pVideos" type="file" accept="video/mp4,video/webm,video/quicktime,video/*">
        <div class="upload-preview" id="pVideoPreview"></div>
      </div>
      <div class="field"><label for="pDesc">Mô tả</label><textarea class="input" id="pDesc" rows="4" placeholder="Kể thật về phòng, về ngõ, về chủ nhà, và về chính bạn. Bài càng cụ thể càng nhiều người nhắn."></textarea></div>
    </div>
    <button class="btn btn-solid btn-block" id="btnSubmitPost">Đăng tin</button>`;
  const amenSet = new Set(), traitSet = new Set();
  renderChipsPlain($('#pAmen'), AMENITIES, amenSet);
  renderChipsPlain($('#pTrait'), TRAITS, traitSet, true);
  let imageFiles = [];
  let videoFiles = [];
  let imagePreviewUrls = [];
  let videoPreviewUrls = [];
  const clearPreviewUrls = () => {
    [...imagePreviewUrls, ...videoPreviewUrls].forEach(url => URL.revokeObjectURL(url));
    imagePreviewUrls = [];
    videoPreviewUrls = [];
  };
  const clearImagePreviewUrls = () => {
    imagePreviewUrls.forEach(url => URL.revokeObjectURL(url));
    imagePreviewUrls = [];
  };
  const clearVideoPreviewUrls = () => {
    videoPreviewUrls.forEach(url => URL.revokeObjectURL(url));
    videoPreviewUrls = [];
  };
  const fileKey = file => `${file.name}__${file.size}__${file.lastModified}`;
  const wireDropZone = (zone, onFiles) => {
    ['dragenter','dragover'].forEach(type => zone.addEventListener(type, e => {
      e.preventDefault();
      zone.classList.add('is-dragover');
    }));
    ['dragleave','drop'].forEach(type => zone.addEventListener(type, e => {
      e.preventDefault();
      zone.classList.remove('is-dragover');
    }));
    zone.addEventListener('drop', e => onFiles([...e.dataTransfer.files]));
  };
  const renderImagePreview = () => {
    const host = $('#pImagePreview');
    clearImagePreviewUrls();
    if(!imageFiles.length){
      host.innerHTML = '<p class="upload-empty">Chưa chọn ảnh. Nếu bỏ trống, web sẽ dùng ảnh minh hoạ.</p>';
      return;
    }
    host.innerHTML = imageFiles.map((file, index) => {
      const url = URL.createObjectURL(file);
      imagePreviewUrls.push(url);
      return `<div class="upload-thumb">
        <img src="${url}" alt="Ảnh đã chọn">
        <button class="upload-remove" type="button" data-remove-image="${index}" aria-label="Xoá ảnh ${file.name}">&times;</button>
        <span>${file.name}</span>
        <small>${fileSizeLabel(file.size)}</small>
      </div>`;
    }).join('');
    $$('[data-remove-image]').forEach(btn => btn.onclick = () => {
      imageFiles.splice(+btn.dataset.removeImage, 1);
      renderImagePreview();
    });
  };
  const renderVideoPreview = () => {
    const host = $('#pVideoPreview');
    clearVideoPreviewUrls();
    if(!videoFiles.length){
      host.innerHTML = '<p class="upload-empty">Chưa chọn video.</p>';
      return;
    }
    host.innerHTML = videoFiles.map((file, index) => {
      const url = URL.createObjectURL(file);
      videoPreviewUrls.push(url);
      return `<div class="upload-thumb upload-thumb-video">
        <video src="${url}" preload="metadata" muted></video>
        <button class="upload-remove" type="button" data-remove-video="${index}" aria-label="Xoá video ${file.name}">&times;</button>
        <span>${file.name}</span>
        <small>${fileSizeLabel(file.size)}</small>
      </div>`;
    }).join('');
    $$('[data-remove-video]').forEach(btn => btn.onclick = () => {
      videoFiles.splice(+btn.dataset.removeVideo, 1);
      renderVideoPreview();
    });
  };
  const addImageFiles = files => {
    const valid = files.filter(file => isImageFile(file) && file.size <= MAX_UPLOAD_IMAGE_BYTES);
    const existing = new Set(imageFiles.map(fileKey));
    imageFiles = [...imageFiles, ...valid.filter(file => !existing.has(fileKey(file)))].slice(0, MAX_UPLOAD_IMAGES);
    renderImagePreview();
    if(imageFiles.length >= MAX_UPLOAD_IMAGES && valid.length) toast('Web chỉ nhận tối đa 5 ảnh.');
    if(valid.length < files.length) toast('Một số ảnh quá lớn hoặc không đúng định dạng.');
  };
  const addVideoFiles = files => {
    const valid = files.filter(file => isVideoFile(file) && file.size <= MAX_UPLOAD_VIDEO_BYTES);
    if(valid.length) videoFiles = valid.slice(0, MAX_UPLOAD_VIDEOS);
    renderVideoPreview();
    if(files.length > MAX_UPLOAD_VIDEOS) toast('Web chỉ nhận 1 video cho mỗi tin.');
    if(valid.length < files.length) toast('Một số video quá lớn hoặc không đúng định dạng.');
  };
  $('#pImages').onchange = e => {
    addImageFiles([...e.target.files]);
    e.target.value = '';
  };
  $('#pVideos').onchange = e => {
    addVideoFiles([...e.target.files]);
    e.target.value = '';
  };
  wireDropZone($('#pImageDrop'), addImageFiles);
  wireDropZone($('#pVideoDrop'), addVideoFiles);
  renderImagePreview();
  renderVideoPreview();
  const readFeeNumber = id => Math.max(0, +$(id).value || 0);
  const updateFeePreview = () => {
    const room = readFeeNumber('#pRoom');
    const fixed = readFeeNumber('#pWater') + readFeeNumber('#pService') + readFeeNumber('#pParking') + readFeeNumber('#pOtherFee');
    $('#pFeePreview').textContent = `Tổng dự kiến: ${money(room + fixed)}/tháng, chưa gồm điện theo công tơ.`;
  };
  ['#pRoom','#pElectric','#pWater','#pService','#pParking','#pOtherFee'].forEach(id => $(id).addEventListener('input', updateFeePreview));
  updateFeePreview();
  $('#postOverlay').hidden = false;
  $('#btnSubmitPost').onclick = async () => {
    const title = $('#pTitle').value.trim();
    if(!title){ toast('Tin cần có tiêu đề'); return; }
    const room = readFeeNumber('#pRoom');
    const billing = {
      electricRate: readFeeNumber('#pElectric'),
      waterFee: readFeeNumber('#pWater'),
      serviceFee: readFeeNumber('#pService'),
      parkingFee: readFeeNumber('#pParking'),
      otherFee: readFeeNumber('#pOtherFee'),
      note: 'Tổng dự kiến chưa gồm tiền điện theo công tơ thực tế.'
    };
    const extra = billing.waterFee + billing.serviceFee + billing.parkingFee + billing.otherFee;
    billing.fixedTotal = extra;
    const submitButton = $('#btnSubmitPost');
    submitButton.disabled = true;
    submitButton.textContent = 'Đang đăng...';

    let uploadedImages = [];
    let uploadedVideos = [];
    if(imageFiles.length || videoFiles.length){
      if(!state.serverOnline){
        submitButton.disabled = false;
        submitButton.textContent = 'Đăng tin';
        toast('Cần chạy backend để lưu ảnh/video từ thiết bị.');
        return;
      }
      try{
        if(imageFiles.length){
          submitButton.textContent = 'Đang tải ảnh...';
          uploadedImages = await uploadImages(imageFiles);
        }
        if(videoFiles.length){
          submitButton.textContent = 'Đang tải video...';
          uploadedVideos = await uploadVideos(videoFiles);
        }
      }catch(err){
        console.warn('Không tải được ảnh/video lên backend.', err);
        submitButton.disabled = false;
        submitButton.textContent = 'Đăng tin';
        toast('Không tải được ảnh/video. Thử file nhỏ hơn hoặc đổi định dạng khác.');
        return;
      }
    }

    const imageSeed = 'new' + Date.now();
    const draft = {
      id: 'U' + Date.now(), type: $('#pType').value, title,
      area: $('#pArea').value, school: SCHOOLS[0], size: +$('#pSize').value,
      priceRoom: room, priceTotal: room + extra, bath: $('#pBath').value,
      billing,
      occupants: 2, gender: 'any',
      amenities: [...amenSet], traits: [...traitSet].length ? [...traitSet] : ['sach-se'],
      desc: $('#pDesc').value.trim() || 'Người đăng chưa viết mô tả.',
      images: uploadedImages.length ? uploadedImages : fallbackListingImages(imageSeed),
      videos: uploadedVideos,
      author: { name: state.user.name, trust: state.user.level, responseRate: 100, phone: state.user.phone, email: state.user.email },
      reviews: [],
      stats: { views: 1, likes: 0, comments: 0, messages: 0, reviews: 0 }, daysAgo: 0,
      user: state.user,
      extra
    };
    let item = draft;
    if(state.serverOnline){
      try{
        const data = await apiRequest('/api/listings', { method:'POST', body:draft });
        item = data.listing;
        state.listings.unshift(item);
      }catch(err){
        console.warn('Không đăng được qua backend, lưu tạm trong trình duyệt.', err);
        state.userPosts.unshift(item);
        store.set('userPosts', state.userPosts);
      }
    }else{
      state.userPosts.unshift(item);
      store.set('userPosts', state.userPosts);
    }
    $('#postOverlay').hidden = true;
    clearPreviewUrls();
    showPostedListing(item);
    toast('Tin đã lên sóng và đang được ghim ở đầu danh sách.');
  };
}

function renderChipsPlain(host, items, set, trait){
  host.innerHTML = '';
  items.forEach(it => {
    const b = document.createElement('button');
    b.className = 'chip' + (trait ? ' is-trait' : '');
    b.textContent = it.label;
    b.onclick = () => { set.has(it.id) ? set.delete(it.id) : set.add(it.id); b.classList.toggle('is-on'); };
    host.appendChild(b);
  });
}

/* ============ 8. CHAT + KHỞI ĐỘNG TRANG ============ */
function renderChatList(){
  const t = state.threads;
  const names = Object.keys(t);
  $('#chatList').hidden = false;
  $('#chatThread').hidden = true;
  $('#chatForm').hidden = true;
  $('#chatWith').textContent = 'Hộp thư';
  $('#chatSub').textContent = names.length + ' cuộc trò chuyện';
  $('#chatList').innerHTML = names.length ? names.map(n => {
    const last = t[n].msgs[t[n].msgs.length - 1];
    return `<div class="chat-row" data-open="${n}">
      <div class="avatar">${initials(n)}</div>
      <div style="flex:1;min-width:0"><b>${n}</b><p>${last ? last.text : t[n].topic}</p></div>
    </div>`;
  }).join('') : `<div style="padding:40px 24px;text-align:center;color:var(--ink-soft)">
      <p style="font-weight:600;color:var(--ink)">Chưa có cuộc trò chuyện nào</p>
      <p style="font-size:13.5px">Mở một tin bạn thích rồi bấm "Mở liên hệ". Roomie chỉ giữ ghi chú liên hệ, không tự giả làm chủ phòng.</p></div>`;
  $$('[data-open]').forEach(r => r.onclick = () => openThread(r.dataset.open));
}

function contactCardHtml(contact = {}){
  if(!contact.phone && !contact.email) return '';
  return `<div class="chat-contact">
    <b>Thông tin liên hệ</b>
    ${contact.phone ? `<span>SĐT/Zalo: ${contact.phone}</span>` : ''}
    ${contact.email ? `<span>Email: ${contact.email}</span>` : ''}
    <small>Roomie không tự trả lời thay chủ phòng. Hai bên tự xác nhận lịch xem phòng và không chuyển cọc trước khi xem trực tiếp.</small>
  </div>`;
}

async function openThread(name, topic = 'Trao đổi', contact = null){
  if(!state.threads[name]){
    if(state.serverOnline && state.user){
      try{
        const data = await apiRequest('/api/chat/open', {
          method:'POST',
          body:{ user:state.user.name, name, topic, contact }
        });
        state.threads[name] = data.thread;
      }catch(err){
        console.warn('Không mở được chat trên backend, dùng chat tạm.', err);
      }
    }
    if(!state.threads[name]){
      state.threads[name] = { topic, contact: contact || {}, msgs: [] };
      store.set('threads', state.threads);
    }
  }
  if(contact){
    state.threads[name].contact = { ...(state.threads[name].contact || {}), ...contact };
  }
  $('#chatDrawer').hidden = false;
  $('#chatList').hidden = true;
  $('#chatThread').hidden = false;
  $('#chatForm').hidden = false;
  $('#chatWith').textContent = name;
  const activeContact = state.threads[name].contact || {};
  $('#chatSub').textContent = (activeContact.phone || activeContact.email) ? contactLine(activeContact) : state.threads[name].topic;
  const th = $('#chatThread');
  const msgs = state.threads[name].msgs || [];
  th.innerHTML = contactCardHtml(activeContact) + (msgs.length
    ? msgs.map(m => `<div class="bubble ${m.me ? 'me' : 'them'}">${m.text}</div>`).join('')
    : '<div class="chat-note">Bạn có thể ghi chú nội dung đã trao đổi ở đây. Web sẽ không tự spam câu trả lời giả.</div>');
  th.scrollTop = th.scrollHeight;
  $('#chatForm').onsubmit = async e => {
    e.preventDefault();
    const v = $('#chatInput').value.trim(); if(!v) return;
    $('#chatInput').value = '';
    if(state.serverOnline && state.user){
      try{
        const data = await apiRequest('/api/chat/message', {
          method:'POST',
          body:{ user:state.user.name, name, topic, text:v }
        });
        state.threads[name] = data.thread;
        if(contact) state.threads[name].contact = { ...(state.threads[name].contact || {}), ...contact };
        await openThread(name, topic);
        $('#chatDot').hidden = false;
        return;
      }catch(err){
        console.warn('Không gửi được chat lên backend, lưu tạm.', err);
      }
    }
    state.threads[name].msgs.push({ me: true, text: v });
    store.set('threads', state.threads);
    await openThread(name, topic);
  };
  $('#chatDot').hidden = true;
}

let motionObserver = null;
function revealElements(elements){
  const els = elements.filter(Boolean);
  if(!els.length) return;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(reduceMotion || !('IntersectionObserver' in window)){
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }
  if(!motionObserver){
    motionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          entry.target.classList.add('is-visible');
          motionObserver.unobserve(entry.target);
        }
      });
    }, { threshold:.12, rootMargin:'0px 0px -48px 0px' });
  }
  els.forEach((el, i) => {
    if(el.classList.contains('motion-item')) return;
    el.classList.add('motion-item');
    el.style.setProperty('--delay', Math.min(i, 8) * 45 + 'ms');
    motionObserver.observe(el);
  });
}

function initMotion(){
  revealElements([
    $('.hero-copy'), $('.hero-board'), $('.quickmatch'), $('.filters'), $('.results-bar'),
    ...$$('#statStrip > div'), ...$$('.ladder li'), ...$$('.steps li'),
    ...$$('.value'), $('.contact-card'), ...$$('.acc details'), ...$$('.source-card')
  ]);
}

/* --- Vẽ các khối nội dung tĩnh --- */
function renderStatic(){
  $('#statStrip').innerHTML = STATS.map(s => `<div><dt>${s.num}</dt><dd>${s.label}</dd></div>`).join('');
  $('#trustLadder').innerHTML = TRUST_LADDER.map(t =>
    `<li><h3>${t.title}</h3><p>${t.desc}</p><ul>${t.items.map(i => `<li>${i}</li>`).join('')}</ul></li>`).join('');
  $('#stepList').innerHTML = STEPS.map(s => `<li><h3>${s.title}</h3><p>${s.desc}</p></li>`).join('');
  $('#valueList').innerHTML = VALUES.map(v => `<div class="value"><h4>${v.title}</h4><p>${v.desc}</p></div>`).join('');
  $('#faqList').innerHTML = FAQS.map(f => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`).join('');
  if($('#sourceList') && typeof REALITY_SOURCES !== 'undefined'){
    $('#sourceList').innerHTML = REALITY_SOURCES.map(s => `<a class="source-card" href="${s.url}" target="_blank" rel="noopener">
      <span>${s.label}</span>
      <b>${s.title}</b>
      <p>${s.desc}</p>
    </a>`).join('');
  }
}

/* --- Ghép nhanh ở hero --- */
function buildQuickMatch(){
  const host = $('#qmChips');
  const quick = TRAITS.slice(0, 8);
  host.innerHTML = '';
  quick.forEach(t => {
    const b = document.createElement('button');
    b.className = 'chip is-trait' + (state.traits.has(t.id) ? ' is-on' : '');
    b.textContent = t.label;
    b.onclick = () => {
      state.traits.has(t.id) ? state.traits.delete(t.id) : state.traits.add(t.id);
      store.set('myTraits', [...state.traits]);
      b.classList.toggle('is-on');
      buildFilters(); applyFilters();
    };
    host.appendChild(b);
  });
  $('#qmGo').onclick = () => document.getElementById('tim-kiem').scrollIntoView();
}

/* --- Khởi động --- */
async function init(){
  await loadBackendData();
  await syncUser();
  await loadThreads();
  renderStatic();
  buildFilters();
  buildQuickMatch();
  applyFilters();
  renderFeed();
  updateAuthUi();
  initMotion();
  $('#heroCount').textContent = allListings().length;

  $('#btnMore').onclick = () => { state.shown += 9; applyFilters(); };
  $('#btnLogin').onclick = () => openAuth(2);
  $('#btnPost').onclick  = () => requireAuth(2, openPost);
  $('#btnChatOpen').onclick = async () => { $('#chatDrawer').hidden = false; await loadThreads(); renderChatList(); };
  $('#btnChatClose').onclick = () => $('#chatDrawer').hidden = true;
  $('#btnMenu').onclick = () => $('#siteNav').classList.toggle('is-open');
  $$('#siteNav a').forEach(a => a.onclick = () => $('#siteNav').classList.remove('is-open'));

  $$('#feedTabs .tab').forEach(t => t.onclick = () => {
    $$('#feedTabs .tab').forEach(x => x.classList.remove('is-active'));
    t.classList.add('is-active');
    state.feedMode = t.dataset.feed;
    renderFeed();
  });

  $('#contactForm').onsubmit = async e => {
    e.preventDefault();
    if(state.serverOnline){
      try{
        await apiRequest('/api/contact', {
          method:'POST',
          body:{
            name:$('#cName').value,
            email:$('#cEmail').value,
            message:$('#cMsg').value
          }
        });
      }catch(err){ console.warn('Không gửi được form liên hệ lên backend.', err); }
    }
    e.target.reset();
    toast('Đã nhận lời nhắn. Nhóm sẽ trả lời trong 24 giờ.');
  };

  $$('.overlay').forEach(o => {
    o.onclick = e => { if(e.target === o || e.target.hasAttribute('data-close')) o.hidden = true; };
  });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape'){
      $$('.overlay').forEach(o => o.hidden = true);
      $('#chatDrawer').hidden = true;
      $('#filterPanel').classList.remove('is-open');
    }
  });
}
document.addEventListener('DOMContentLoaded', init);
