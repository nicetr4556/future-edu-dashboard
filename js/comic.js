// 개념 만화 보기: comic.html?c=MAT-1-04
// 만화 대본은 data/comics.js 의 window.COMICS 에 있습니다.
// 한 컷 = { cap: 장면 설명, board: 칠판 글(줄바꿈 \n), kid: 나, friend: 친구, bot: 배움봇, mood: "smile"|"wow"|"worry" }
(function () {
  var C = window.CURRICULUM;
  var COMICS = window.COMICS || {};
  var byId = {};
  C.concepts.forEach(function (c) { byId[c.id] = c; });
  var color = {};
  C.subjects.forEach(function (s) { color[s.code] = s.color; });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  // 글 속 분수(1/2, (1×1)/(2×3))를 위아래로 쌓은 분수 모양으로 바꿔 보여 준다
  function mathText(v) {
    return esc(v).replace(/\(([^()]+)\)\/\(([^()]+)\)|(\d+)\/(\d+)/g, function (m, a, b, c, d) {
      return '<span class="frac"><span>' + (a || c) + "</span><span>" + (b || d) + "</span></span>";
    });
  }

  // 캐릭터 그림 (guide.js 의 그림을 빌려 씀)
  function kidSvg(shirt, mood) {
    return '<svg viewBox="16 0 70 125" aria-hidden="true">' + Guide.kid(50, 30, shirt, mood || "smile") + "</svg>";
  }
  function botSvg() {
    // 배움봇: AI 도우미 로봇
    return '<svg viewBox="0 0 100 125" aria-hidden="true">' +
      '<line x1="50" y1="6" x2="50" y2="18" stroke="#2b2f36" stroke-width="3"/><circle cx="50" cy="6" r="5" fill="#ffcf3f"/>' +
      '<rect x="22" y="18" width="56" height="44" rx="14" fill="#dfe7f2" stroke="#2b2f36" stroke-width="3"/>' +
      '<rect x="30" y="26" width="40" height="26" rx="8" fill="#22324a"/>' +
      '<circle cx="41" cy="38" r="4.5" fill="#7ee3ff"/><circle cx="59" cy="38" r="4.5" fill="#7ee3ff"/>' +
      '<path d="M43 46 q7 5 14 0" stroke="#7ee3ff" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<rect x="28" y="66" width="44" height="40" rx="10" fill="#9fb8de" stroke="#2b2f36" stroke-width="3"/>' +
      '<circle cx="50" cy="84" r="7" fill="#ffcf3f" stroke="#2b2f36" stroke-width="2"/>' +
      '<path d="M28 76 L14 92 M72 76 L86 64" stroke="#2b2f36" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="34" y="106" width="10" height="14" rx="3" fill="#2b2f36"/><rect x="56" y="106" width="10" height="14" rx="3" fill="#2b2f36"/>' +
      "</svg>";
  }

  function panelHtml(p, i) {
    var who = [];
    who.push({ key: "kid", name: "나", svg: kidSvg("#ffb347", p.mood), say: p.kid });
    if (p.friend) who.push({ key: "friend", name: "친구", svg: kidSvg("#7cc4a0", "smile"), say: p.friend });
    if (p.bot || !p.friend) who.push({ key: "bot", name: "배움봇", svg: botSvg(), say: p.bot });
    return '<figure class="cut">' +
      '<span class="no">' + (i + 1) + "</span>" +
      (p.cap ? '<p class="cap">' + esc(p.cap) + "</p>" : "") +
      (p.board ? '<div class="board">' + p.board.split("\n").map(function (l) { return "<span>" + mathText(l) + "</span>"; }).join("") + "</div>" : "") +
      '<div class="stage n' + who.length + '">' + who.map(function (w) {
        return '<div class="actor ' + w.key + '">' +
          (w.say ? '<div class="say">' + mathText(w.say) + "</div>" : '<div class="say empty"></div>') +
          '<div class="fig">' + w.svg + "</div><small>" + w.name + "</small></div>";
      }).join("") + "</div></figure>";
  }

  function render() {
    var id = (new URLSearchParams(location.search).get("c") || location.hash.replace("#", "") || "").toUpperCase();
    var c = byId[id];
    var app = document.getElementById("comic");
    if (!c) {
      app.innerHTML = '<main class="wrap"><h1>개념 만화</h1><p>개념을 찾을 수 없어요. 지도나 카드의 QR 코드를 다시 찍어 주세요.</p></main>';
      return;
    }
    document.title = c.title + " · 개념 만화";
    document.documentElement.style.setProperty("--c", color[c.subject]);
    var panels = COMICS[c.id];
    var pre = c.prerequisites.map(function (pid) { return byId[pid]; });
    var next = C.concepts.filter(function (x) { return x.prerequisites.indexOf(c.id) >= 0; });
    function link(x) { return '<a href="?c=' + x.id + '">' + esc(x.title) + "</a>"; }
    app.innerHTML = '<header class="top"><span class="subj">' + esc(c.subjectName) + "</span><small>" + esc(c.area) + "</small>" +
      "<h1>" + esc(c.title) + "</h1></header>" +
      '<main class="wrap">' +
      (panels ? '<div class="cuts">' + panels.map(panelHtml).join("") + "</div>"
        : '<div class="soon"><b>만화를 그리는 중이에요</b><p>곧 이 자리에서 만화로 볼 수 있어요. 그동안 아래 큰 생각을 읽어 보세요.</p></div>') +
      '<section class="more"><h2>큰 생각</h2><p>' + esc(c.bigIdea) + "</p>" +
      (pre.length ? "<h2>먼저 알면 좋은 개념</h2><p>" + pre.map(link).join(" · ") + "</p>" : "") +
      (next.length ? "<h2>다음에 도전할 개념</h2><p>" + next.map(link).join(" · ") + "</p>" : "") +
      "<h2>이해했는지 확인하는 방법</h2><p>" + c.assessment.map(esc).join(" · ") + "</p>" +
      '<p class="app"><a class="btn" href="./#/">배움 지도 웹앱 열기</a></p></section></main>';
  }

  render();
  window.addEventListener("popstate", render);
})();
