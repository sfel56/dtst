(function () {
  'use strict';

  const API_URL = 'https://api.yaohud.cn/api/v5/duitang';
  const API_KEY = 'wQMXemL3YaPcBSckZuP';

  const els = {
    searchForm: document.getElementById('searchForm'),
    searchInput: document.getElementById('searchInput'),
    searchBtn: document.getElementById('searchBtn'),
    hotTags: document.getElementById('hotTags'),
    numSelect: document.getElementById('numSelect'),
    randomBtn: document.getElementById('randomBtn'),
    gallery: document.getElementById('gallery'),
    resultInfo: document.getElementById('resultInfo'),
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    empty: document.getElementById('empty'),
    pagination: document.getElementById('pagination'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    pageInfo: document.getElementById('pageInfo'),
    lightbox: document.getElementById('lightbox'),
    lightboxClose: document.getElementById('lightboxClose'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxInfo: document.getElementById('lightboxInfo'),
  };

  const state = {
    keyword: '',
    page: 1,
    num: 30,
    loading: false,
    allItems: [],
    totalPages: 0,
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setLoading(loading) {
    state.loading = loading;
    els.searchBtn.disabled = loading;
    els.loading.classList.toggle('hidden', !loading);
  }

  function showError(message) {
    els.error.textContent = message;
    els.error.classList.remove('hidden');
    els.empty.classList.add('hidden');
  }

  function hideStates() {
    els.error.classList.add('hidden');
    els.empty.classList.add('hidden');
  }

  async function request(params) {
    const query = new URLSearchParams({ key: API_KEY, ...params });
    const res = await fetch(`${API_URL}?${query.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
      },
    });
    if (!res.ok) {
      throw new Error(`请求失败（HTTP ${res.status}）`);
    }
    return res.json();
  }

  function renderCard(item) {
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');

    const img = document.createElement('img');
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.src = item.Url;
    img.alt = item.Msg || '堆糖图片';

    const mask = document.createElement('div');
    mask.className = 'card-mask';

    const info = document.createElement('div');
    info.className = 'card-info';

    const title = document.createElement('div');
    title.className = 'card-title';
    title.textContent = item.Msg || '未命名';

    const sub = document.createElement('div');
    sub.className = 'card-sub';
    const dims = item.Width && item.Height ? `${item.Width}×${item.Height} · ` : '';
    sub.textContent = `${dims}${item.Pretty || item.Add_Time || ''}`;

    info.appendChild(title);
    info.appendChild(sub);
    mask.appendChild(info);
    card.appendChild(img);
    card.appendChild(mask);

    const open = function () {
      openLightbox(item);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });

    return card;
  }

  function renderLocal() {
    els.gallery.innerHTML = '';
    const all = state.allItems || [];
    const totalPages = Math.max(1, Math.ceil(all.length / state.num));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * state.num;
    const list = all.slice(start, start + state.num);

    if (!list.length) {
      els.empty.classList.remove('hidden');
      hideStates();
    } else {
      hideStates();
    }

    const fragment = document.createDocumentFragment();
    list.forEach(function (item) {
      fragment.appendChild(renderCard(item));
    });
    els.gallery.appendChild(fragment);

    state.totalPages = totalPages;
    els.resultInfo.innerHTML = state.keyword
      ? `「<strong>${escapeHtml(state.keyword)}</strong>」已加载 <strong>${all.length}</strong> 张图片`
      : '';
    updatePagination();
  }

  function updatePagination() {
    els.pageInfo.textContent = `第 ${state.page} 页 / 共 ${state.totalPages} 页`;
    els.prevBtn.disabled = state.page <= 1;
    els.nextBtn.disabled = state.page >= state.totalPages;
    els.pagination.classList.toggle('hidden', !state.keyword);
  }

  async function doSearch(keyword) {
    if (state.loading) return;
    if (!keyword) {
      showError('请输入搜索关键词');
      return;
    }

    hideStates();
    els.gallery.innerHTML = '';
    els.resultInfo.textContent = `正在搜索「${keyword}」…`;
    setLoading(true);

    try {
      const params = { msg: keyword, num: 100 };
      const result = await request(params);

      if (result.code !== 200 || !result.data || result.data.code !== 1) {
        const msg = (result.data && result.data.text) || result.msg || '搜索失败';
        throw new Error(msg);
      }

      state.keyword = keyword;
      state.allItems = result.data.data || [];
      state.page = 1;
      renderLocal();
    } catch (err) {
      els.resultInfo.textContent = '';
      showError(err.message || '网络异常，请稍后重试');
      els.pagination.classList.add('hidden');
    } finally {
      setLoading(false);
    }
  }

  function fetchRandom() {
    if (state.loading) return;
    if (!state.allItems || !state.allItems.length) {
      showError('请先搜索关键词，再从结果中随机抽取一张');
      return;
    }
    const pool = state.allItems;
    const item = pool[Math.floor(Math.random() * pool.length)];
    openLightbox(item);
  }

  function openLightbox(item) {
    els.lightboxImg.referrerPolicy = 'no-referrer';
    els.lightboxImg.src = item.Url;
    els.lightboxImg.alt = item.Msg || '堆糖图片';
    const dims = item.Width && item.Height ? `${item.Width} × ${item.Height} 像素` : '';
    els.lightboxInfo.textContent = [item.Msg, dims, item.Pretty || item.Add_Time].filter(Boolean).join(' · ');
    els.lightbox.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    els.lightbox.classList.add('hidden');
    els.lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  els.searchForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const keyword = els.searchInput.value.trim();
    if (!keyword) {
      showError('请输入搜索关键词');
      els.searchInput.focus();
      return;
    }
    hideStates();
    state.num = Number(els.numSelect.value);
    doSearch(keyword);
  });

  els.hotTags.addEventListener('click', function (e) {
    const btn = e.target.closest('.tag');
    if (!btn) return;
    els.searchInput.value = btn.dataset.tag;
    hideStates();
    state.num = Number(els.numSelect.value);
    doSearch(btn.dataset.tag);
  });

  els.numSelect.addEventListener('change', function () {
    if (!state.keyword) return;
    state.num = Number(els.numSelect.value);
    state.page = 1;
    renderLocal();
  });

  els.randomBtn.addEventListener('click', fetchRandom);

  els.prevBtn.addEventListener('click', function () {
    if (state.page > 1) {
      state.page -= 1;
      renderLocal();
      els.gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  els.nextBtn.addEventListener('click', function () {
    if (state.page < state.totalPages) {
      state.page += 1;
      renderLocal();
      els.gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  els.lightboxClose.addEventListener('click', closeLightbox);
  els.lightbox.addEventListener('click', function (e) {
    if (e.target === els.lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });
})();
