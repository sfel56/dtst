(function () {
  'use strict';

  var API_URL = 'https://api.yaohud.cn/api/v5/duitang';
  var API_KEY = 'wQMXemL3YaPcBSckZuP';
  var THEME_KEY = 'dtst-theme';

  function $(id) { return document.getElementById(id); }

  var els = {
    themeBtn: $('themeBtn'),
    searchForm: $('searchForm'),
    searchInput: $('searchInput'),
    searchBtn: $('searchBtn'),
    queryStatus: $('queryStatus'),
    hotTags: $('hotTags'),
    numSelect: $('numSelect'),
    randomBtn: $('randomBtn'),
    gallery: $('gallery'),
    resultInfo: $('resultInfo'),
    loading: $('loading'),
    error: $('error'),
    empty: $('empty'),
    pagination: $('pagination'),
    prevBtn: $('prevBtn'),
    nextBtn: $('nextBtn'),
    pageInfo: $('pageInfo'),
    lightbox: $('lightbox'),
    lightboxClose: $('lightboxClose'),
    lightboxImg: $('lightboxImg'),
    lightboxInfo: $('lightboxInfo')
  };

  var state = {
    keyword: '',
    page: 1,
    num: 15,
    loading: false,
    allItems: [],
    totalPages: 0
  };

  function hasClass(el, name) {
    return (' ' + el.className + ' ').indexOf(' ' + name + ' ') >= 0;
  }

  function addClass(el, name) {
    if (!hasClass(el, name)) el.className += (el.className ? ' ' : '') + name;
  }

  function removeClass(el, name) {
    el.className = (' ' + el.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }

  function setHidden(el, hidden) {
    if (hidden) addClass(el, 'hidden');
    else removeClass(el, 'hidden');
  }

  function trimText(text) {
    return String(text || '').replace(/^\s+|\s+$/g, '');
  }

  function setQueryStatus(type, message, animated) {
    var el = els.queryStatus;
    var dots;
    var i;
    el.className = 'query-status' + (type === 'success' ? ' success' : (type === 'error' ? ' error' : ''));
    el.style.display = 'block';
    el.innerHTML = '';
    if (animated) {
      var spinner = document.createElement('span');
      spinner.className = 'query-spinner';
      el.appendChild(spinner);
    }
    el.appendChild(document.createTextNode(message));
    if (animated) {
      dots = document.createElement('span');
      dots.className = 'query-dots';
      for (i = 1; i <= 3; i++) {
        var dot = document.createElement('span');
        dot.className = 'dot-' + i;
        dot.appendChild(document.createTextNode('.'));
        dots.appendChild(dot);
      }
      el.appendChild(dots);
    }
  }

  function setControlsDisabled(disabled) {
    var tags = els.hotTags.getElementsByTagName('button');
    var i;
    els.searchBtn.disabled = disabled;
    els.searchBtn.innerHTML = disabled ? '搜索中…' : '搜索';
    els.randomBtn.disabled = disabled;
    els.numSelect.disabled = disabled;
    for (i = 0; i < tags.length; i++) tags[i].disabled = disabled;
    if (disabled) {
      els.prevBtn.disabled = true;
      els.nextBtn.disabled = true;
    }
  }

  function setLoading(loading) {
    state.loading = loading;
    setControlsDisabled(loading);
    setHidden(els.loading, !loading);
    if (!loading) updatePagination();
  }

  function showError(message) {
    els.error.textContent = message;
    setHidden(els.error, false);
    setHidden(els.empty, true);
  }

  function hideStates() {
    setHidden(els.error, true);
    setHidden(els.empty, true);
  }

  function requestSearch(keyword, onSuccess, onFailure) {
    var url = API_URL + '?key=' + encodeURIComponent(API_KEY) +
      '&msg=' + encodeURIComponent(keyword) + '&num=100';
    var xhr = new XMLHttpRequest();
    var finished = false;
    var timer = null;

    function succeed(data) {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      onSuccess(data);
    }

    function fail(message) {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      onFailure(message);
    }

    try {
      xhr.open('GET', url, true);
      xhr.timeout = 20000;
      timer = setTimeout(function () {
        try { xhr.abort(); } catch (e) {}
        fail('搜索失败：请求超时（20 秒），请检查网络后重试');
      }, 20500);

      xhr.onreadystatechange = function () {
        var result;
        if (xhr.readyState !== 4 || finished) return;
        if (xhr.status < 200 || xhr.status >= 300) {
          fail('搜索失败：接口返回 HTTP ' + xhr.status + '，请稍后重试');
          return;
        }
        try {
          result = JSON.parse(xhr.responseText);
        } catch (e) {
          fail('搜索失败：接口返回的数据无法解析，请稍后重试');
          return;
        }
        succeed(result);
      };
      xhr.onerror = function () {
        fail('搜索失败：网络错误或接口跨域受限，请检查网络后重试');
      };
      xhr.ontimeout = function () {
        fail('搜索失败：请求超时（20 秒），请检查网络后重试');
      };
      xhr.onabort = function () {
        fail('搜索已取消，请重新点击搜索');
      };
      xhr.send();
    } catch (e) {
      fail('搜索失败：无法发起请求，可能接口跨域或已失效');
    }
  }

  function imageUrl(item) {
    var url = item && item.Url ? String(item.Url) : '';
    return url.replace(/^http:\/\//i, 'https://');
  }

  function itemTitle(item) {
    return item && item.Msg ? String(item.Msg) : '未命名';
  }

  function itemSub(item) {
    var dims = item && item.Width && item.Height ? item.Width + '×' + item.Height : '';
    var time = item ? (item.Pretty || item.Add_Time || '') : '';
    if (dims && time) return dims + ' · ' + time;
    return dims || time;
  }

  function renderCard(item) {
    var card = document.createElement('div');
    var img = document.createElement('img');
    var mask = document.createElement('div');
    var info = document.createElement('div');
    var title = document.createElement('div');
    var sub = document.createElement('div');
    var touchStartAt = 0;
    var suppressClickUntil = 0;

    card.className = 'card-item';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', itemTitle(item));

    img.setAttribute('loading', 'lazy');
    img.setAttribute('referrerpolicy', 'no-referrer');
    try { img.referrerPolicy = 'no-referrer'; } catch (e) {}
    img.src = imageUrl(item);
    img.alt = item && item.Msg ? String(item.Msg) : '堆糖图片';
    img.onerror = function () {
      addClass(img, 'img-error');
      img.alt = '图片加载失败';
    };

    mask.className = 'card-mask';
    info.className = 'card-info';
    title.className = 'card-title';
    title.textContent = itemTitle(item);
    sub.className = 'card-sub';
    sub.textContent = itemSub(item);

    info.appendChild(title);
    info.appendChild(sub);
    mask.appendChild(info);
    card.appendChild(img);
    card.appendChild(mask);

    card.onclick = function () {
      if (new Date().getTime() < suppressClickUntil) return;
      openLightbox(item);
    };
    card.onkeydown = function (e) {
      e = e || window.event;
      if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
        if (e.preventDefault) e.preventDefault();
        openLightbox(item);
      }
    };
    card.ontouchstart = function () {
      touchStartAt = new Date().getTime();
    };
    card.ontouchend = function () {
      if (touchStartAt && new Date().getTime() - touchStartAt > 550) {
        suppressClickUntil = new Date().getTime() + 800;
      }
      touchStartAt = 0;
    };
    card.oncontextmenu = function () {
      suppressClickUntil = new Date().getTime() + 800;
    };

    return card;
  }

  function updatePagination() {
    els.pageInfo.textContent = '第 ' + state.page + ' 页 / 共 ' + state.totalPages + ' 页';
    els.prevBtn.disabled = state.loading || state.page <= 1;
    els.nextBtn.disabled = state.loading || state.page >= state.totalPages;
    setHidden(els.pagination, !state.keyword || !state.allItems.length);
  }

  function renderLocal() {
    var all = state.allItems || [];
    var totalPages = Math.max(1, Math.ceil(all.length / state.num));
    var start;
    var list;
    var fragment;
    var i;

    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;
    start = (state.page - 1) * state.num;
    list = all.slice(start, start + state.num);

    els.gallery.innerHTML = '';
    setHidden(els.error, true);
    setHidden(els.empty, list.length !== 0);

    fragment = document.createDocumentFragment();
    for (i = 0; i < list.length; i++) fragment.appendChild(renderCard(list[i]));
    els.gallery.appendChild(fragment);

    state.totalPages = totalPages;
    if (state.keyword) {
      els.resultInfo.innerHTML = '';
      els.resultInfo.appendChild(document.createTextNode('「'));
      var strongKeyword = document.createElement('strong');
      strongKeyword.textContent = state.keyword;
      els.resultInfo.appendChild(strongKeyword);
      els.resultInfo.appendChild(document.createTextNode('」已加载 '));
      var strongCount = document.createElement('strong');
      strongCount.textContent = String(all.length);
      els.resultInfo.appendChild(strongCount);
      els.resultInfo.appendChild(document.createTextNode(' 张图片'));
    } else {
      els.resultInfo.textContent = '输入关键词开始搜索';
    }
    updatePagination();
  }

  function finishWithError(message) {
    state.keyword = '';
    state.allItems = [];
    state.page = 1;
    state.totalPages = 0;
    els.gallery.innerHTML = '';
    els.resultInfo.textContent = '搜索未完成';
    showError(message);
    setQueryStatus('error', message, false);
    setLoading(false);
    updatePagination();
  }

  function doSearch(keyword) {
    var startedAt;
    if (state.loading) return;
    keyword = trimText(keyword);
    if (!keyword) {
      showError('请输入搜索关键词');
      setQueryStatus('error', '请输入搜索关键词', false);
      els.searchInput.focus();
      return;
    }

    state.num = parseInt(els.numSelect.value, 10) || 15;
    hideStates();
    els.gallery.innerHTML = '';
    els.resultInfo.textContent = '正在搜索「' + keyword + '」…';
    setHidden(els.pagination, true);
    setQueryStatus('', '正在搜索「' + keyword + '」', true);
    setLoading(true);
    startedAt = new Date().getTime();

    requestSearch(keyword, function (result) {
      var items;
      var seconds;
      if (!result || result.code !== 200 || !result.data || result.data.code !== 1) {
        var msg = result && result.data && result.data.text ? result.data.text :
          (result && result.msg ? result.msg : '搜索失败');
        finishWithError(String(msg));
        return;
      }
      items = result.data.data;
      if (!items || Object.prototype.toString.call(items) !== '[object Array]') {
        finishWithError('搜索失败：接口返回的图片列表格式异常');
        return;
      }
      state.keyword = keyword;
      state.allItems = items;
      state.page = 1;
      renderLocal();
      seconds = ((new Date().getTime() - startedAt) / 1000).toFixed(1);
      setQueryStatus('success', '搜索成功：共 ' + items.length + ' 张图片 · 用时 ' + seconds + ' 秒', false);
      setLoading(false);
    }, function (message) {
      finishWithError(message);
    });
  }

  function pickRandom() {
    var item;
    if (state.loading) return;
    if (!state.allItems || !state.allItems.length) {
      showError('请先搜索关键词，再从结果中随机抽取一张');
      setQueryStatus('error', '请先搜索关键词，再从结果中随机抽取一张', false);
      return;
    }
    item = state.allItems[Math.floor(Math.random() * state.allItems.length)];
    hideStates();
    openLightbox(item);
  }

  function openLightbox(item) {
    var dims = item && item.Width && item.Height ? item.Width + ' × ' + item.Height + ' 像素' : '';
    var parts = [];
    if (item && item.Msg) parts.push(String(item.Msg));
    if (dims) parts.push(dims);
    if (item && (item.Pretty || item.Add_Time)) parts.push(String(item.Pretty || item.Add_Time));
    parts.push('长按图片可保存');

    els.lightboxImg.setAttribute('referrerpolicy', 'no-referrer');
    try { els.lightboxImg.referrerPolicy = 'no-referrer'; } catch (e) {}
    els.lightboxImg.onerror = function () {
      els.lightboxInfo.textContent = '图片加载失败，请关闭后重试';
    };
    els.lightboxImg.src = imageUrl(item);
    els.lightboxImg.alt = item && item.Msg ? String(item.Msg) : '堆糖图片';
    els.lightboxInfo.textContent = parts.join(' · ');
    setHidden(els.lightbox, false);
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    setHidden(els.lightbox, true);
    els.lightboxImg.onerror = null;
    els.lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  function scrollToGallery() {
    var top = 0;
    var el = els.gallery;
    while (el) {
      top += el.offsetTop || 0;
      el = el.offsetParent;
    }
    window.scrollTo(0, Math.max(0, top - 12));
  }

  function applyTheme(light) {
    var cls = document.body.className.replace(/\blight\b/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    document.body.className = light ? (cls ? cls + ' light' : 'light') : cls;
    try {
      if (window.localStorage) localStorage.setItem(THEME_KEY, light ? 'light' : 'dark');
    } catch (e) {}
  }

  function isLightTheme() {
    return /\blight\b/.test(document.body.className);
  }

  els.themeBtn.onclick = function () {
    applyTheme(!isLightTheme());
  };

  els.searchForm.onsubmit = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    doSearch(els.searchInput.value);
    return false;
  };

  els.hotTags.onclick = function (e) {
    var target = e && e.target ? e.target : window.event.srcElement;
    var keyword;
    if (state.loading || !target || !hasClass(target, 'tag')) return;
    keyword = target.getAttribute('data-tag') || '';
    els.searchInput.value = keyword;
    doSearch(keyword);
  };

  els.numSelect.onchange = function () {
    state.num = parseInt(els.numSelect.value, 10) || 15;
    if (!state.keyword || state.loading) return;
    state.page = 1;
    renderLocal();
  };

  els.randomBtn.onclick = pickRandom;

  els.prevBtn.onclick = function () {
    if (state.loading || state.page <= 1) return;
    state.page -= 1;
    renderLocal();
    scrollToGallery();
  };

  els.nextBtn.onclick = function () {
    if (state.loading || state.page >= state.totalPages) return;
    state.page += 1;
    renderLocal();
    scrollToGallery();
  };

  els.lightboxClose.onclick = closeLightbox;
  els.lightbox.onclick = function (e) {
    var target = e && e.target ? e.target : window.event.srcElement;
    if (target === els.lightbox) closeLightbox();
  };
  document.onkeydown = function (e) {
    e = e || window.event;
    if (e.key === 'Escape' || e.keyCode === 27) closeLightbox();
  };

  updatePagination();
})();
