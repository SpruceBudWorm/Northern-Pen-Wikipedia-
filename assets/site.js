/* The Northern Pen — Wikipedia-Style Archive Interactive Helpers */
(function () {
  'use strict';

  function getRootPrefix() {
    var meta = document.querySelector('meta[name="wiki-root"]');
    return meta ? meta.getAttribute('content') : './';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* 1. Client-side Wikipedia Search Bar */
  function initSearch() {
    var input = document.getElementById('wiki-search-input');
    var resultsBox = document.getElementById('wiki-search-results');
    var form = document.getElementById('wiki-search-form');
    if (!input || !resultsBox) return;

    var root = getRootPrefix();
    var items = window.NORTHERN_PEN_INDEX || [];
    var activeIndex = -1;
    var currentMatches = [];

    function renderResults(query) {
      var q = query.trim().toLowerCase();
      if (!q) {
        resultsBox.classList.remove('open');
        resultsBox.innerHTML = '';
        currentMatches = [];
        activeIndex = -1;
        return;
      }

      var terms = q.split(/\s+/).filter(Boolean);
      var scored = [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var hay = (it.t + ' ' + it.d + ' ' + (it.h || '') + ' ' + (it.s || '')).toLowerCase();
        var ok = true;
        for (var j = 0; j < terms.length; j++) {
          if (hay.indexOf(terms[j]) === -1) {
            ok = false;
            break;
          }
        }
        if (ok) {
          var score = 0;
          if (it.d.indexOf(q) === 0) score += 100;
          else if (it.d.indexOf(q) !== -1) score += 60;
          if ((it.h || '').toLowerCase().indexOf(q) !== -1) score += 40;
          scored.push({ item: it, score: score });
        }
      }

      scored.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.item.d < b.item.d ? -1 : 1;
      });

      currentMatches = scored.slice(0, 25);
      activeIndex = -1;

      if (currentMatches.length === 0) {
        resultsBox.innerHTML = '<div class="mw-search-empty">No matching issues found for &ldquo;' + escapeHtml(query) + '&rdquo;.</div>';
        resultsBox.classList.add('open');
        return;
      }

      var html = '';
      if (scored.length > 25) {
        html += '<div class="mw-search-empty">Showing top 25 of ' + scored.length + ' matching issues</div>';
      }
      for (var k = 0; k < currentMatches.length; k++) {
        var m = currentMatches[k].item;
        var snippet = m.h || m.s || (m.p + ' pages');
        html += '<a class="mw-search-result-item" href="' + root + 'issues/' + encodeURIComponent(m.f) + '" data-idx="' + k + '">' +
          '<div class="mw-search-result-title">' + escapeHtml(m.t) + ' <span style="font-weight:400;color:#54595d;">(' + m.p + ' pp.)</span></div>' +
          '<div class="mw-search-result-meta">' + escapeHtml(snippet) + '</div>' +
          '</a>';
      }
      resultsBox.innerHTML = html;
      resultsBox.classList.add('open');
    }

    input.addEventListener('input', function () {
      renderResults(input.value);
    });

    input.addEventListener('focus', function () {
      if (input.value.trim()) renderResults(input.value);
    });

    input.addEventListener('keydown', function (e) {
      var links = resultsBox.querySelectorAll('.mw-search-result-item');
      if (!links.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % links.length;
        updateActive(links);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + links.length) % links.length;
        updateActive(links);
      } else if (e.key === 'Escape') {
        resultsBox.classList.remove('open');
      } else if (e.key === 'Enter' && activeIndex >= 0) {
        e.preventDefault();
        window.location.href = links[activeIndex].getAttribute('href');
      }
    });

    function updateActive(links) {
      for (var i = 0; i < links.length; i++) {
        links[i].classList.toggle('active', i === activeIndex);
      }
      if (links[activeIndex]) {
        links[activeIndex].scrollIntoView({ block: 'nearest' });
      }
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var links = resultsBox.querySelectorAll('.mw-search-result-item');
        if (links.length > 0) {
          window.location.href = links[0].getAttribute('href');
        } else {
          renderResults(input.value);
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (!resultsBox.contains(e.target) && e.target !== input) {
        resultsBox.classList.remove('open');
      }
    });
  }

  /* 2. Random Issue Link */
  function initRandomLinks() {
    var root = getRootPrefix();
    var items = window.NORTHERN_PEN_INDEX || [];
    var links = document.querySelectorAll('[data-random-issue]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) {
        if (!items.length) return;
        e.preventDefault();
        var pick = items[Math.floor(Math.random() * items.length)];
        window.location.href = root + 'issues/' + encodeURIComponent(pick.f);
      });
    }
  }

  /* 3. OCR View Mode Toggle (Formatted Columns vs Raw Text) */
  function initOcrToggle() {
    var btn = document.getElementById('toggle-ocr-mode');
    var formatted = document.getElementById('ocr-formatted');
    var raw = document.getElementById('ocr-raw');
    if (!btn || !formatted || !raw) return;

    btn.addEventListener('click', function () {
      var showingRaw = raw.style.display !== 'none';
      if (showingRaw) {
        raw.style.display = 'none';
        formatted.style.display = '';
        btn.textContent = 'Switch to raw OCR text';
      } else {
        formatted.style.display = 'none';
        raw.style.display = '';
        btn.textContent = 'Switch to formatted columns';
      }
    });
  }

  /* 4. Embedded PDF Viewer Toggle */
  function initPdfToggle() {
    var btn = document.getElementById('toggle-pdf-viewer');
    var wrap = document.getElementById('pdf-frame-wrap');
    if (!btn || !wrap) return;

    btn.addEventListener('click', function () {
      var isOpen = wrap.classList.contains('visible');
      if (isOpen) {
        wrap.classList.remove('visible');
        btn.textContent = 'Open embedded PDF viewer';
      } else {
        var url = btn.getAttribute('data-pdf-url');
        if (!wrap.querySelector('iframe') && url) {
          var iframe = document.createElement('iframe');
          iframe.className = 'pdf-frame';
          iframe.src = url;
          iframe.title = 'Embedded PDF edition of The Northern Pen';
          wrap.appendChild(iframe);
        }
        wrap.classList.add('visible');
        btn.textContent = 'Hide embedded PDF viewer';
      }
    });
  }

  /* 5. Table Filter on Year Index Pages */
  function initTableFilter() {
    var filterInput = document.getElementById('year-table-filter');
    var monthSelect = document.getElementById('year-month-filter');
    var table = document.getElementById('issues-table');
    var counter = document.getElementById('filter-count');
    if (!table || (!filterInput && !monthSelect)) return;

    var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'));
    function applyFilter() {
      var q = filterInput ? filterInput.value.trim().toLowerCase() : '';
      var m = monthSelect ? monthSelect.value : '';
      var visible = 0;
      rows.forEach(function (row) {
        var text = row.textContent.toLowerCase();
        var rowMonth = row.getAttribute('data-month') || '';
        var matchQ = !q || text.indexOf(q) !== -1;
        var matchM = !m || rowMonth === m;
        var show = matchQ && matchM;
        row.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      if (counter) {
        counter.textContent = 'Showing ' + visible + ' of ' + rows.length + ' issues';
      }
    }

    if (filterInput) filterInput.addEventListener('input', applyFilter);
    if (monthSelect) monthSelect.addEventListener('change', applyFilter);
  }

  /* 6. Active TOC Scroll Spy */
  function initTocSpy() {
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.mw-toc-list a[href^="#"]'));
    if (!tocLinks.length || !('IntersectionObserver' in window)) return;

    var sections = tocLinks
      .map(function (a) {
        var id = a.getAttribute('href').slice(1);
        return { link: a, el: document.getElementById(id) };
      })
      .filter(function (x) { return x.el; });

    if (!sections.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          tocLinks.forEach(function (l) { l.classList.remove('active'); });
          for (var i = 0; i < sections.length; i++) {
            if (sections[i].el === entry.target) {
              sections[i].link.classList.add('active');
              break;
            }
          }
        }
      });
    }, { rootMargin: '-15% 0px -70% 0px' });

    sections.forEach(function (s) { observer.observe(s.el); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSearch();
    initRandomLinks();
    initOcrToggle();
    initPdfToggle();
    initTableFilter();
    initTocSpy();
  });
})();
