// 화면 그리기. 주소(#/...)에 따라 알맞은 화면을 보여줍니다.
//   #/                  처음 화면 (학생/교사 고르기)
//   #/student/S01       학생: 내 학습 계획
//   #/student/S01/browse 학생: 개념 고르기
//   #/student/S01/guide 학생: 만화로 보는 사용법 (처음 들어오면 먼저 보임)
//   #/guide             사용법 (학생을 고르기 전)
//   #/teacher           교사 대시보드
//   #/teacher/S01       교사: 학생 한 명 자세히 보기
(function () {
  var C = window.CURRICULUM;
  var S = window.Store;
  var conceptById = {};
  C.concepts.forEach(function (c) { conceptById[c.id] = c; });
  var subjectByCode = {};
  C.subjects.forEach(function (s) { subjectByCode[s.code] = s; });

  var STALE_DAYS = 7; // 학습 중에 이 날짜보다 오래 머무르면 교사 화면에 표시
  var DAY = 86400000;
  var app = document.getElementById("app");

  // 화면 상태 (주소에 넣지 않는 것들)
  var ui = { subject: "ALL", query: "", modal: null, teacherSort: "attention" };

  // ---------- 도우미 ----------
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function daysAgo(ts) {
    if (!ts) return "-";
    var d = Math.floor((Date.now() - ts) / DAY);
    if (d <= 0) return "오늘";
    if (d === 1) return "어제";
    return d + "일 전";
  }
  function badge(status) {
    if (!status) return "";
    return '<span class="badge st-' + status + '">' + esc(S.statusLabel(status)) + "</span>";
  }
  function subjectTag(code) {
    var s = subjectByCode[code];
    return '<span class="subj" style="--c:' + s.color + '">' + esc(s.name) + "</span>";
  }
  function counts(progress) {
    var n = { planned: 0, learning: 0, stuck: 0, done: 0, total: 0 };
    Object.keys(progress).forEach(function (id) { n[progress[id].status]++; n.total++; });
    return n;
  }
  function stackBar(n, total) {
    total = total || n.total || 1;
    return '<div class="stack" title="예정 ' + n.planned + " · 학습 중 " + n.learning + " · 도움 필요 " + n.stuck + " · 완료 " + n.done + '">' +
      ["done", "learning", "stuck", "planned"].map(function (k) {
        return n[k] ? '<i class="st-' + k + '" style="width:' + (100 * n[k] / total) + '%"></i>' : "";
      }).join("") + "</div>";
  }
  function legend() {
    return '<div class="legend">' + ["done", "learning", "stuck", "planned"].map(function (k) {
      return '<span><i class="dot st-' + k + '"></i>' + esc(S.statusLabel(k)) + "</span>";
    }).join("") + "</div>";
  }
  function missingPrereqs(studentId, concept) {
    return concept.prerequisites.filter(function (id) {
      var e = S.entry(studentId, id);
      return !e || e.status !== "done";
    });
  }
  function isStale(e) {
    return e.status === "learning" && Date.now() - e.updatedAt > STALE_DAYS * DAY;
  }
  function studentLabel(s) { return esc(s.name) + ' <small>(' + esc(s.nickname) + ")</small>"; }

  // ---------- 공통 틀 ----------
  function header(crumbs) {
    return '<header class="top"><a href="#/" class="brand">우리가 만드는 배움 지도</a>' +
      '<nav class="crumbs">' + crumbs + "</nav></header>";
  }

  // ---------- 처음 화면 ----------
  function viewHome() {
    var list = S.students().map(function (s) {
      var n = counts(S.progressOf(s.id));
      return '<a class="pick" href="#/student/' + s.id + '"><b>' + esc(s.nickname) + "</b><span>" + esc(s.name) +
        "</span>" + stackBar(n) + "</a>";
    }).join("");
    return header("") +
      '<main class="wrap">' +
      '<section class="hero"><h1>배울 개념을 내가 고르고, 내 속도로 익혀요</h1>' +
      "<p>초등 5학년 10개 교과의 핵심 개념 " + C.concepts.length + "개가 들어 있어요. 학생은 개념을 골라 학습 계획을 세우고 상태를 표시하고, 선생님은 반 전체가 어디쯤 있는지 한눈에 봅니다.</p>" +
      '<p><a class="btn ghost" href="#/guide">처음이라면? 만화로 사용법 보기</a></p>' +
      '<p class="notice">지금 보이는 학생은 모두 <b>가상 학생</b>입니다. 기록은 이 브라우저에만 저장돼요.</p></section>' +
      '<section class="role"><div><h2>학생으로 들어가기</h2><div class="picks">' + list + "</div></div>" +
      '<div class="teacher-card"><h2>교사</h2><p>학생별 진행 상태, 도움이 필요한 학생, 오래 머무르는 개념을 봅니다.</p>' +
      '<a class="btn primary" href="#/teacher">교사 대시보드 열기</a></div></section>' +
      "</main>";
  }

  // ---------- 학생: 내 학습 계획 ----------
  function studentTabs(s, active) {
    return '<div class="tabs"><a class="' + (active === "plan" ? "on" : "") + '" href="#/student/' + s.id + '">내 학습 계획</a>' +
      '<a class="' + (active === "browse" ? "on" : "") + '" href="#/student/' + s.id + '/browse">개념 고르기</a>' +
      '<a class="' + (active === "guide" ? "on" : "") + '" href="#/student/' + s.id + '/guide">사용법 만화</a></div>';
  }

  function conceptMini(s, c, e, opts) {
    var miss = missingPrereqs(s.id, c);
    var stale = isStale(e);
    var next = { planned: "learning", learning: "done", stuck: "learning" }[e.status];
    var nextLabel = { planned: "시작하기", learning: "완료했어요", stuck: "다시 해볼래요" }[e.status];
    return '<article class="mini">' +
      '<div class="mini-top">' + subjectTag(c.subject) + '<small>' + esc(c.area) + "</small></div>" +
      '<button class="link title" data-act="open" data-id="' + c.id + '">' + esc(c.title) + "</button>" +
      (miss.length && e.status !== "done" ? '<p class="warn">먼저 알면 좋은 개념: ' + miss.map(function (id) { return esc(conceptById[id].title); }).join(", ") + "</p>" : "") +
      (stale ? '<p class="warn">학습 중으로 ' + daysAgo(e.updatedAt).replace(" 전", "") + "째예요</p>" : "") +
      (e.note ? '<p class="note">메모: ' + esc(e.note) + "</p>" : "") +
      '<div class="mini-actions">' +
      (next ? '<button class="btn small" data-act="set" data-id="' + c.id + '" data-st="' + next + '">' + nextLabel + "</button>" : "") +
      (e.status === "learning" ? '<button class="btn small ghost" data-act="set" data-id="' + c.id + '" data-st="stuck">도움 요청</button>' : "") +
      '<span class="when">' + daysAgo(e.updatedAt) + "</span>" +
      "</div></article>";
  }

  function viewStudent(s) {
    var mine = S.progressOf(s.id);
    var n = counts(mine);
    var cols = S.STATUSES.map(function (st) {
      var ids = Object.keys(mine).filter(function (id) { return mine[id].status === st.key; })
        .sort(function (a, b) { return mine[b].updatedAt - mine[a].updatedAt; });
      return '<section class="col"><h3>' + badge(st.key) + " <span>" + ids.length + "</span></h3><p class=\"hint\">" + esc(st.desc) + "</p>" +
        (ids.length ? ids.map(function (id) { return conceptMini(s, conceptById[id], mine[id]); }).join("") : '<p class="empty">아직 없어요</p>') +
        "</section>";
    }).join("");

    var bySubject = C.subjects.map(function (sub) {
      var total = C.concepts.filter(function (c) { return c.subject === sub.code; }).length;
      var m = { planned: 0, learning: 0, stuck: 0, done: 0, total: 0 };
      Object.keys(mine).forEach(function (id) {
        if (conceptById[id] && conceptById[id].subject === sub.code) { m[mine[id].status]++; m.total++; }
      });
      return '<div class="subrow">' + subjectTag(sub.code) + stackBar(m, total) + "<small>" + m.done + " / " + total + "</small></div>";
    }).join("");

    return header('<a href="#/">처음</a> › ' + studentLabel(s)) +
      '<main class="wrap">' +
      '<section class="me"><div><h1>' + esc(s.nickname) + "의 배움 지도</h1>" +
      "<p>계획에 넣은 개념 " + n.total + "개 · 완료 " + n.done + "개 · 학습 중 " + n.learning + "개" + (n.stuck ? " · 도움 필요 " + n.stuck + "개" : "") + "</p></div>" +
      '<a class="btn primary" href="#/student/' + s.id + '/browse">+ 개념 고르기</a></section>' +
      studentTabs(s, "plan") +
      '<div class="board">' + cols + "</div>" +
      '<section class="panel"><h2>교과별 진행 <small>(막대 길이 = 그 교과의 전체 개념 수)</small></h2>' + legend() + bySubject + "</section>" +
      "</main>";
  }

  // ---------- 학생: 개념 고르기 ----------
  function viewBrowse(s) {
    var chips = '<button class="chip ' + (ui.subject === "ALL" ? "on" : "") + '" data-act="subject" data-code="ALL">전체</button>' +
      C.subjects.map(function (sub) {
        return '<button class="chip ' + (ui.subject === sub.code ? "on" : "") + '" style="--c:' + sub.color + '" data-act="subject" data-code="' + sub.code + '">' + esc(sub.name) + "</button>";
      }).join("");
    var q = ui.query.trim();
    var list = C.concepts.filter(function (c) {
      if (ui.subject !== "ALL" && c.subject !== ui.subject) return false;
      if (q && (c.title + " " + c.area + " " + c.subjectName).indexOf(q) < 0) return false;
      return true;
    });
    // 교과·영역별로 묶기
    var groups = [];
    list.forEach(function (c) {
      var key = c.subject + "|" + c.area;
      var g = groups[groups.length - 1];
      if (!g || g.key !== key) groups.push(g = { key: key, sample: c, items: [] });
      g.items.push(c);
    });
    var html = groups.map(function (g) {
      return '<section class="area"><header>' + subjectTag(g.sample.subject) + "<h3>" + esc(g.sample.area) + '</h3></header>' +
        '<p class="idea"><b>큰 생각</b> · ' + esc(g.sample.bigIdea) + "</p>" +
        '<div class="cards">' + g.items.map(function (c) {
          var e = S.entry(s.id, c.id);
          var miss = missingPrereqs(s.id, c);
          return '<article class="card ' + (e ? "in" : "") + '">' +
            '<button class="link title" data-act="open" data-id="' + c.id + '">' + esc(c.title) + "</button>" +
            (c.prerequisites.length ? '<p class="pre ' + (miss.length ? "miss" : "ok") + '">먼저 알면 좋은 개념: ' +
              c.prerequisites.map(function (id) { return esc(conceptById[id].title); }).join(", ") + "</p>" : "") +
            '<div class="card-foot">' + (e ? badge(e.status) + ' <button class="btn small ghost" data-act="set" data-id="' + c.id + '" data-st="">빼기</button>'
              : '<button class="btn small" data-act="set" data-id="' + c.id + '" data-st="planned">계획에 넣기</button>') + "</div>" +
            "</article>";
        }).join("") + "</div></section>";
    }).join("");

    return header('<a href="#/">처음</a> › <a href="#/student/' + s.id + '">' + studentLabel(s) + "</a> › 개념 고르기") +
      '<main class="wrap">' + studentTabs(s, "browse") +
      '<div class="filters"><div class="chips">' + chips + "</div>" +
      '<input id="q" type="search" placeholder="개념 찾기 (예: 분수, 조선, 날씨)" value="' + esc(ui.query) + '"></div>' +
      '<p class="hint">' + list.length + "개 개념 · 파란 개념 이름을 누르면 카드 뒷면(큰 생각, 먼저 알면 좋은 개념, 확인 방법)을 볼 수 있어요.</p>" +
      (html || '<p class="empty">찾는 개념이 없어요.</p>') + "</main>";
  }

  // ---------- 만화로 보는 사용법 ----------
  function viewGuide(s, firstTime) {
    var crumbs = s ? '<a href="#/">처음</a> › <a href="#/student/' + s.id + '">' + studentLabel(s) + "</a> › 사용법"
      : '<a href="#/">처음</a> › 사용법';
    var go = s ? '<button class="btn primary big" data-act="guide-done">알겠어요, 시작할래요!</button>'
      : '<a class="btn primary big" href="#/">알겠어요, 내 이름 고르러 가기</a>';
    return header(crumbs) +
      '<main class="wrap guide">' + (s && !firstTime ? studentTabs(s, "guide") : "") +
      "<h1>" + (s ? esc(s.nickname) + ", 반가워요! " : "") + "배움 지도는 이렇게 써요</h1>" +
      '<p class="lead">배울 것을 <b>내가 고르고</b>, <b>내 속도로</b> 익히고, 막히면 <b>손을 드는</b> 곳이에요.</p>' +
      Guide.comicHtml(s && s.nickname) +
      '<section class="panel"><h2>처음 보는 말, 이런 뜻이에요</h2>' + Guide.glossaryHtml(!s) + "</section>" +
      '<div class="go">' + go + "</div></main>";
  }

  // ---------- 교사 대시보드 ----------
  function studentStats(s) {
    var mine = S.progressOf(s.id);
    var n = counts(mine);
    var last = 0, stale = [], learning = [], stuck = [];
    Object.keys(mine).forEach(function (id) {
      var e = mine[id];
      if (e.updatedAt > last) last = e.updatedAt;
      if (e.status === "learning") learning.push(id);
      if (e.status === "stuck") stuck.push(id);
      if (isStale(e)) stale.push(id);
    });
    return { s: s, n: n, last: last, stale: stale, learning: learning, stuck: stuck, attention: stuck.length * 2 + stale.length };
  }

  function viewTeacher() {
    var stats = S.students().map(studentStats);
    var sorters = {
      attention: function (a, b) { return b.attention - a.attention || a.s.number - b.s.number; },
      number: function (a, b) { return a.s.number - b.s.number; },
      done: function (a, b) { return b.n.done - a.n.done; },
      recent: function (a, b) { return a.last - b.last; },
    };
    stats.sort(sorters[ui.teacherSort]);

    var totalStuck = stats.reduce(function (a, x) { return a + x.stuck.length; }, 0);
    var needHelp = stats.filter(function (x) { return x.stuck.length; }).length;
    var staleCount = stats.reduce(function (a, x) { return a + x.stale.length; }, 0);
    var doneAvg = stats.length ? (stats.reduce(function (a, x) { return a + x.n.done; }, 0) / stats.length).toFixed(1) : 0;

    var kpis = '<div class="kpis">' +
      kpi("학생 수", stats.length + "명", "가상 학생") +
      kpi("도움 필요", needHelp + "명", "개념 " + totalStuck + "개에서 막힘", needHelp ? "alert" : "") +
      kpi("오래 머무름", staleCount + "건", "학습 중 " + STALE_DAYS + "일 넘김", staleCount ? "warn" : "") +
      kpi("평균 완료", doneAvg + "개", "학생 1명당 완료한 개념") + "</div>";

    var sortBtns = [["attention", "살펴볼 순"], ["number", "번호순"], ["done", "완료 많은 순"], ["recent", "활동 오래된 순"]].map(function (x) {
      return '<button class="chip ' + (ui.teacherSort === x[0] ? "on" : "") + '" data-act="tsort" data-k="' + x[0] + '">' + x[1] + "</button>";
    }).join("");

    var rows = stats.map(function (x) {
      var now = x.stuck.concat(x.learning).slice(0, 3).map(function (id) {
        var e = S.entry(x.s.id, id);
        return '<span class="pill st-' + e.status + '">' + esc(conceptById[id].title) + "</span>";
      }).join("");
      return '<tr><td><a href="#/teacher/' + x.s.id + '">' + studentLabel(x.s) + "</a></td>" +
        "<td>" + stackBar(x.n) + "</td>" +
        '<td class="num">' + x.n.planned + '</td><td class="num">' + x.n.learning + '</td><td class="num ' + (x.n.stuck ? "hot" : "") + '">' + x.n.stuck + '</td><td class="num">' + x.n.done + "</td>" +
        '<td class="nowrap">' + daysAgo(x.last) + (x.stale.length ? ' <span class="pill st-stale">' + x.stale.length + "개 머무름</span>" : "") + "</td>" +
        '<td class="now">' + (now || '<span class="muted">-</span>') + "</td></tr>";
    }).join("");

    // 교과 × 학생 완료 히트맵
    var heat = '<table class="heat"><thead><tr><th></th>' + C.subjects.map(function (sub) { return "<th>" + esc(sub.name) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      S.students().map(function (s) {
        var mine = S.progressOf(s.id);
        return "<tr><th>" + esc(s.nickname) + "</th>" + C.subjects.map(function (sub) {
          var total = 0, done = 0, stuck = 0;
          C.concepts.forEach(function (c) {
            if (c.subject !== sub.code) return;
            total++;
            var e = mine[c.id];
            if (e && e.status === "done") done++;
            if (e && e.status === "stuck") stuck++;
          });
          var r = done / total;
          return '<td style="--a:' + Math.min(1, r * 2.2).toFixed(2) + '" title="' + esc(s.nickname) + " · " + esc(sub.name) + ": 완료 " + done + "/" + total + (stuck ? ", 도움 필요 " + stuck : "") + '">' + (done || "") + (stuck ? '<b class="hot">!</b>' : "") + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table>";

    // 여러 학생이 막힌 개념
    var stuckCount = {};
    stats.forEach(function (x) { x.stuck.concat(x.stale).forEach(function (id) { (stuckCount[id] = stuckCount[id] || []).push(x.s); }); });
    var hard = Object.keys(stuckCount).sort(function (a, b) { return stuckCount[b].length - stuckCount[a].length; }).slice(0, 8);
    var hardHtml = hard.length ? '<ol class="hard">' + hard.map(function (id) {
      return "<li>" + subjectTag(conceptById[id].subject) + ' <button class="link" data-act="open" data-id="' + id + '">' + esc(conceptById[id].title) + "</button> <small>" +
        stuckCount[id].length + "명: " + stuckCount[id].map(function (s) { return esc(s.nickname); }).join(", ") + "</small></li>";
    }).join("") + "</ol>" : '<p class="empty">막히거나 오래 머무는 개념이 없어요.</p>';

    return header('<a href="#/">처음</a> › 교사 대시보드') +
      '<main class="wrap wide"><div class="me"><h1>교사 대시보드</h1><a class="btn ghost" href="#/guide">학생용 사용법 만화 보기</a></div>' + kpis +
      '<section class="panel"><div class="panel-head"><h2>학생별 진행 상태</h2><div class="chips">' + sortBtns + "</div></div>" + legend() +
      '<div class="scroll"><table class="grid"><thead><tr><th>학생</th><th>진행</th><th>예정</th><th>학습 중</th><th>도움 필요</th><th>완료</th><th>최근 활동</th><th>지금 하는 개념</th></tr></thead><tbody>' + rows + "</tbody></table></div></section>" +
      '<div class="two"><section class="panel"><h2>함께 살펴볼 개념 <small>(도움 필요 또는 오래 머무름)</small></h2>' + hardHtml + "</section>" +
      '<section class="panel"><h2>교과별 완료 현황 <small>(숫자 = 완료한 개념 수, ! = 도움 필요)</small></h2><div class="scroll">' + heat + "</div></section></div>" +
      '<section class="panel tools"><h2>데이터</h2><p class="hint">기록은 이 브라우저에만 저장됩니다. 다른 컴퓨터와 공유하려면 이후 단계에서 서버 저장을 붙입니다.</p>' +
      '<button class="btn ghost" data-act="export">기록 내려받기(JSON)</button> <button class="btn ghost" data-act="reset">데모 데이터 다시 만들기</button></section>' +
      "</main>";
  }
  function kpi(label, value, sub, tone) {
    return '<div class="kpi ' + (tone || "") + '"><span>' + esc(label) + "</span><b>" + esc(value) + "</b><small>" + esc(sub) + "</small></div>";
  }

  function viewTeacherStudent(s) {
    var mine = S.progressOf(s.id);
    var n = counts(mine);
    var ids = Object.keys(mine).sort(function (a, b) {
      var order = { stuck: 0, learning: 1, planned: 2, done: 3 };
      return order[mine[a].status] - order[mine[b].status] || mine[b].updatedAt - mine[a].updatedAt;
    });
    var rows = ids.map(function (id) {
      var c = conceptById[id], e = mine[id];
      var miss = missingPrereqs(s.id, c);
      var select = '<select data-act="tset" data-id="' + id + '">' + S.STATUSES.map(function (st) {
        return '<option value="' + st.key + '"' + (st.key === e.status ? " selected" : "") + ">" + esc(st.label) + "</option>";
      }).join("") + "</select>";
      var hist = e.history.map(function (h) { return esc(S.statusLabel(h.status)) + " " + new Date(h.at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }); }).join(" → ");
      return "<tr><td>" + subjectTag(c.subject) + '</td><td><button class="link" data-act="open" data-id="' + id + '">' + esc(c.title) + "</button>" +
        (miss.length && e.status !== "done" ? '<div class="warn">선수 개념 미완료: ' + miss.map(function (m) { return esc(conceptById[m].title); }).join(", ") + "</div>" : "") +
        "</td><td>" + badge(e.status) + (isStale(e) ? ' <span class="pill st-stale">머무름</span>' : "") + "</td><td class=\"nowrap\">" + daysAgo(e.updatedAt) +
        '</td><td class="hist">' + hist + "</td><td>" + select + "</td></tr>";
    }).join("");
    return header('<a href="#/">처음</a> › <a href="#/teacher">교사 대시보드</a> › ' + studentLabel(s)) +
      '<main class="wrap wide"><h1>' + studentLabel(s) + "</h1>" +
      '<div class="kpis">' + kpi("계획한 개념", n.total + "개", "") + kpi("학습 중", n.learning + "개", "") +
      kpi("도움 필요", n.stuck + "개", "", n.stuck ? "alert" : "") + kpi("완료", n.done + "개", "") + "</div>" +
      '<section class="panel"><h2>개념별 상태와 기록</h2><p class="hint">오른쪽에서 선생님이 상태를 바꿀 수 있어요 (예: 도움을 준 뒤 "학습 중"으로).</p>' +
      '<div class="scroll"><table class="grid"><thead><tr><th>교과</th><th>개념</th><th>상태</th><th>최근</th><th>지나온 길</th><th>상태 바꾸기</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="empty">아직 계획에 넣은 개념이 없어요.</td></tr>') + "</tbody></table></div></section>" +
      '<section class="panel future"><h2>다음 단계에서 들어올 자리</h2><ul><li>평가·피드백 기록 (개념별 평가 방법에 맞춘 결과와 교사 피드백)</li><li>학생 산출물</li><li>여러 개념을 묶은 융합 프로젝트</li><li>AI의 개념 설명과 학습 추천</li></ul></section>' +
      "</main>";
  }

  // ---------- 개념 카드 자세히 보기 (모달) ----------
  function modalHtml() {
    if (!ui.modal) return "";
    var c = conceptById[ui.modal];
    var r = route();
    var sid = r.studentId;
    var kidMode = r.role === "student";
    var e = sid ? S.entry(sid, c.id) : null;
    var nextOf = C.concepts.filter(function (x) { return x.prerequisites.indexOf(c.id) >= 0; });
    var projects = C.projectExamples.filter(function (p) { return p.conceptIds.indexOf(c.id) >= 0; });
    function conceptLink(id) {
      var st = sid ? S.entry(sid, id) : null;
      return '<button class="link" data-act="open" data-id="' + id + '">' + esc(conceptById[id].title) + "</button>" + (st ? " " + badge(st.status) : "");
    }
    var actions = "";
    if (sid && r.role === "student") {
      actions = '<div class="modal-actions">' + (e ? "지금 상태: " + badge(e.status) + " " : "") +
        S.STATUSES.map(function (st) {
          return '<button class="btn small ' + (e && e.status === st.key ? "" : "ghost") + '" data-act="set" data-id="' + c.id + '" data-st="' + st.key + '">' + esc(st.label) + "</button>";
        }).join("") + (e ? ' <button class="btn small ghost" data-act="set" data-id="' + c.id + '" data-st="">계획에서 빼기</button>' : "") +
        (e ? '<label class="note-box">메모 <input id="note" value="' + esc(e.note || "") + '" placeholder="어떻게 공부할지(책, 영상, 교구 등), 궁금한 점"></label>' : "") +
        "</div>";
    }
    return '<div class="overlay" data-act="close"><div class="modal" role="dialog" aria-modal="true">' +
      '<button class="x" data-act="close" aria-label="닫기">×</button>' +
      '<div class="mini-top">' + subjectTag(c.subject) + "<small>" + esc(c.area) + " · " + esc(c.id) + "</small></div>" +
      "<h2>" + esc(c.title) + "</h2>" +
      '<p><a class="btn small" href="comic.html?c=' + c.id + '" target="_blank" rel="noopener">' + (kidMode ? "4컷 만화로 보기" : "개념 만화 보기") + "</a></p>" +
      '<dl><dt>' + (kidMode ? "큰 생각" : "핵심 아이디어") + "</dt><dd>" + esc(c.bigIdea) + "</dd>" +
      "<dt>" + (kidMode ? "먼저 알면 좋은 개념" : "선수 개념") + "</dt><dd>" + (c.prerequisites.length ? c.prerequisites.map(conceptLink).join("<br>") : "없음") + "</dd>" +
      (nextOf.length ? "<dt>" + (kidMode ? "다음에 도전할 개념" : "이어지는 개념") + "</dt><dd>" + nextOf.map(function (x) { return conceptLink(x.id); }).join("<br>") + "</dd>" : "") +
      (kidMode ? "" : "<dt>성취기준</dt><dd>" + (c.standards.length ? c.standards.map(esc).join(", ") : '<span class="muted">고시 원문과 대조 후 입력 예정</span>') + "</dd>") +
      "<dt>" + (kidMode ? "이해했는지 확인하는 방법" : "평가 방법(제안)") + "</dt><dd>" + c.assessment.map(function (a) { return '<span class="pill">' + esc(a) + "</span>"; }).join(" ") + "</dd>" +
      (projects.length ? "<dt>" + (kidMode ? "여러 과목을 묶은 프로젝트 예" : "융합 프로젝트 예시") + "</dt><dd>" + projects.map(function (p) { return "<b>" + esc(p.title) + "</b> → " + esc(p.output); }).join("<br>") + "</dd>" : "") +
      "</dl>" + actions + "</div></div>";
  }

  // ---------- 주소 해석과 그리기 ----------
  function route() {
    var parts = (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean);
    if (parts[0] === "student" && S.student(parts[1])) return { role: "student", studentId: parts[1], tab: parts[2] === "browse" || parts[2] === "guide" ? parts[2] : "plan" };
    if (parts[0] === "guide") return { role: "guide" };
    if (parts[0] === "teacher") return { role: "teacher", studentId: S.student(parts[1]) ? parts[1] : null };
    return { role: "home" };
  }

  function render() {
    var r = route();
    var html;
    if (r.role === "student") {
      var st = S.student(r.studentId);
      if (r.tab === "guide" || !S.seenGuide(st.id)) html = viewGuide(st, !S.seenGuide(st.id));
      else html = r.tab === "browse" ? viewBrowse(st) : viewStudent(st);
    } else if (r.role === "guide") html = viewGuide(null);
    else if (r.role === "teacher") html = r.studentId ? viewTeacherStudent(S.student(r.studentId)) : viewTeacher();
    else html = viewHome();
    var focusQ = document.activeElement && document.activeElement.id === "q";
    var caret = focusQ ? document.activeElement.selectionStart : 0;
    app.innerHTML = html + modalHtml();
    document.body.classList.toggle("modal-open", !!ui.modal);
    if (focusQ) { var q = document.getElementById("q"); q.focus(); q.setSelectionRange(caret, caret); }
  }

  // ---------- 클릭·입력 처리 ----------
  app.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    var r = route();
    if (act === "close") {
      if (t.classList.contains("overlay") && ev.target !== t) return; // 모달 안쪽 클릭은 무시
      ui.modal = null;
    } else if (act === "open") {
      ui.modal = t.getAttribute("data-id");
    } else if (act === "set" && r.studentId) {
      S.setStatus(r.studentId, t.getAttribute("data-id"), t.getAttribute("data-st") || null);
    } else if (act === "guide-done" && r.studentId) {
      S.markGuideSeen(r.studentId);
      if (r.tab !== "plan") { location.hash = "#/student/" + r.studentId; return; }
    } else if (act === "subject") {
      ui.subject = t.getAttribute("data-code");
    } else if (act === "tsort") {
      ui.teacherSort = t.getAttribute("data-k");
    } else if (act === "export") {
      var blob = new Blob([S.exportJSON()], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "learning-records.json";
      a.click();
      return;
    } else if (act === "reset") {
      S.reset();
    } else return;
    render();
  });

  app.addEventListener("input", function (ev) {
    if (ev.target.id === "q") { ui.query = ev.target.value; render(); }
  });
  app.addEventListener("change", function (ev) {
    var t = ev.target;
    var r = route();
    if (t.getAttribute("data-act") === "tset" && r.studentId) { S.setStatus(r.studentId, t.getAttribute("data-id"), t.value); render(); }
    if (t.id === "note" && r.studentId && ui.modal) { S.setNote(r.studentId, ui.modal, t.value); render(); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && ui.modal) { ui.modal = null; render(); }
  });
  window.addEventListener("hashchange", function () { ui.modal = null; window.scrollTo(0, 0); render(); });

  render();
})();
