// 학생용 안내: 4컷 만화와 쉬운 단어 풀이.
// 그림은 모두 SVG로 직접 그려서 인터넷 연결 없이도 보입니다.
(function () {
  var INK = "#2b2f36";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  // 학생 캐릭터. mood: "smile" | "wow" | "worry"
  function kid(x, y, shirt, mood, armUp) {
    var mouth = mood === "wow" ? '<ellipse cx="' + x + '" cy="' + (y + 9) + '" rx="4" ry="5" fill="' + INK + '"/>'
      : mood === "worry" ? '<path d="M' + (x - 6) + " " + (y + 11) + " q6 -5 12 0" + '" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
      : '<path d="M' + (x - 7) + " " + (y + 7) + " q7 7 14 0" + '" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    var arm = armUp
      ? '<path d="M' + (x + 16) + " " + (y + 36) + " L" + (x + 30) + " " + (y - 8) + '" stroke="#f2c9a5" stroke-width="7" stroke-linecap="round"/>'
      : '<path d="M' + (x + 16) + " " + (y + 38) + " L" + (x + 26) + " " + (y + 62) + '" stroke="#f2c9a5" stroke-width="7" stroke-linecap="round"/>';
    return "<g>" +
      '<path d="M' + (x - 20) + " " + (y + 92) + " v-40 a20 20 0 0 1 40 0 v40 z" + '" fill="' + shirt + '"/>' +
      '<path d="M' + (x - 16) + " " + (y + 38) + " L" + (x - 26) + " " + (y + 62) + '" stroke="#f2c9a5" stroke-width="7" stroke-linecap="round"/>' +
      arm +
      '<circle cx="' + x + '" cy="' + y + '" r="23" fill="#f7d7b9"/>' +
      '<path d="M' + (x - 24) + " " + (y - 2) + " a24 24 0 0 1 48 0 q-10 -10 -24 -8 q-14 -2 -24 8 z" + '" fill="#3a2b25"/>' +
      '<circle cx="' + (x - 8) + '" cy="' + (y + 1) + '" r="2.8" fill="' + INK + '"/><circle cx="' + (x + 8) + '" cy="' + (y + 1) + '" r="2.8" fill="' + INK + '"/>' +
      '<circle cx="' + (x - 14) + '" cy="' + (y + 8) + '" r="3.5" fill="#f4a9a0" opacity=".6"/><circle cx="' + (x + 14) + '" cy="' + (y + 8) + '" r="3.5" fill="#f4a9a0" opacity=".6"/>' +
      mouth + "</g>";
  }

  // 선생님 캐릭터 (안경)
  function teacher(x, y) {
    return "<g>" +
      '<path d="M' + (x - 24) + " " + (y + 112) + " v-56 a24 24 0 0 1 48 0 v56 z" + '" fill="#4f6d8f"/>' +
      '<path d="M' + (x - 6) + " " + (y + 34) + " l6 14 l6 -14 z" + '" fill="#fff"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="24" fill="#f1cfae"/>' +
      '<path d="M' + (x - 25) + " " + (y - 4) + " a25 25 0 0 1 50 0 q-25 -14 -50 0 z" + '" fill="#2f2622"/>' +
      '<circle cx="' + (x - 9) + '" cy="' + (y + 2) + '" r="7" fill="none" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="' + (x + 9) + '" cy="' + (y + 2) + '" r="7" fill="none" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M' + (x - 2) + " " + (y + 2) + " h4" + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="' + (x - 9) + '" cy="' + (y + 2) + '" r="2" fill="' + INK + '"/><circle cx="' + (x + 9) + '" cy="' + (y + 2) + '" r="2" fill="' + INK + '"/>' +
      '<path d="M' + (x - 7) + " " + (y + 12) + " q7 6 14 0" + '" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      "</g>";
  }

  // 개념 카드 그림
  function card(x, y, w, h, color, label, rot) {
    var cx = x + w / 2, cy = y + h / 2;
    return '<g transform="rotate(' + (rot || 0) + " " + cx + " " + cy + ')">' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="#fff" stroke="' + color + '" stroke-width="3"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.round(h * 0.3) + '" rx="7" fill="' + color + '"/>' +
      '<rect x="' + x + '" y="' + (y + h * 0.3 - 6) + '" width="' + w + '" height="6" fill="' + color + '"/>' +
      (label ? '<text x="' + cx + '" y="' + (y + h * 0.66) + '" font-size="' + (w > 70 ? 13 : 11) + '" font-weight="700" text-anchor="middle" fill="' + INK + '">' + esc(label) + "</text>" : "") +
      "</g>";
  }

  // 말풍선 (꼬리 방향: tx,ty 로 향함)
  function bubble(x, y, w, h, lines, tx, ty, tone) {
    var fill = tone === "alert" ? "#fff1f0" : "#fff";
    var stroke = tone === "alert" ? "#e5534b" : INK;
    var bx = Math.max(x + 14, Math.min(x + w - 14, tx));
    var by = ty > y ? y + h : y;
    var text = lines.map(function (t, i) {
      return '<text x="' + (x + w / 2) + '" y="' + (y + 22 + i * 19) + '" font-size="14.5" font-weight="700" text-anchor="middle" fill="' + INK + '">' + esc(t) + "</text>";
    }).join("");
    return "<g>" +
      '<path d="M' + (bx - 9) + " " + by + " L" + tx + " " + ty + " L" + (bx + 9) + " " + by + ' z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>' +
      '<path d="M' + (bx - 7.5) + " " + by + " H" + (bx + 7.5) + '" stroke="' + fill + '" stroke-width="4"/>' +
      text + "</g>";
  }

  function frame(bg, body) {
    return '<svg viewBox="0 0 340 250" role="img" xmlns="http://www.w3.org/2000/svg" font-family="Pretendard, Apple SD Gothic Neo, Malgun Gothic, Noto Sans KR, sans-serif">' +
      '<rect width="340" height="250" fill="' + bg + '"/>' + body + "</svg>";
  }

  function panels(name) {
    var nick = name || "구름";
    var josa = /[가-힣]$/.test(nick) && (nick.charCodeAt(nick.length - 1) - 0xac00) % 28 ? "이" : "";
    return [
      {
        title: "배울 것이 카드에 들어 있어요",
        text: "5학년 때 배울 것들이 개념 카드에 하나씩 담겨 있어요. 카드 한 장이 배울 것 하나예요.",
        svg: frame("#eaf3ff",
          card(132, 128, 50, 66, "#e05d5d", "국어", -10) + card(182, 118, 50, 66, "#3d7be0", "수학", -3) +
          card(232, 122, 50, 66, "#d9902b", "사회", 4) + card(280, 134, 50, 66, "#2fa36b", "과학", 10) +
          kid(70, 128, "#ffb347", "wow") +
          bubble(108, 16, 214, 64, ["와, 배울 게", "카드로 다 있네!"], 92, 104)),
      },
      {
        title: "내가 배울 카드를 골라요",
        text: "하고 싶은 카드를 골라 '계획에 넣기'를 눌러요. 먼저 알면 좋은 카드도 알려 줘요.",
        svg: frame("#fff6e5",
          kid(78, 128, "#7cc4a0", "smile", true) +
          card(108, 96, 92, 62, "#3d7be0", "분수의 곱셈", 8) +
          card(226, 150, 92, 58, "#9fb6d8", "약분·통분", 0) +
          '<path d="M222 172 C 206 172, 196 168, 186 160" stroke="#8a6400" stroke-width="2.5" fill="none" stroke-dasharray="5 4" marker-end="url(#ah)"/>' +
          '<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#8a6400"/></marker></defs>' +
          '<text x="272" y="226" font-size="12.5" font-weight="700" text-anchor="middle" fill="#8a6400">먼저 알면 좋아요</text>' +
          bubble(166, 14, 160, 64, ["이걸 내 계획에", "넣을래!"], 150, 82)),
      },
      {
        title: "내 속도로 카드를 옮겨요",
        text: "시작하면 '학습 중', 다 이해하면 '완료'로 옮겨요. 친구와 순서가 달라도 괜찮아요.",
        svg: frame("#eefaf2",
          '<rect x="112" y="92" width="218" height="130" rx="10" fill="#fff" stroke="#cfd6cf" stroke-width="2"/>' +
          '<text x="148" y="114" font-size="13" font-weight="700" text-anchor="middle" fill="#6b7078">예정</text>' +
          '<text x="221" y="114" font-size="13" font-weight="700" text-anchor="middle" fill="#3d8bfd">학습 중</text>' +
          '<text x="294" y="114" font-size="13" font-weight="700" text-anchor="middle" fill="#2da44e">완료</text>' +
          '<path d="M185 100 V214 M258 100 V214" stroke="#e4e2dc" stroke-width="2"/>' +
          card(124, 126, 48, 38, "#b9bec7", "", 0) + card(124, 170, 48, 38, "#b9bec7", "", 0) +
          card(197, 150, 48, 38, "#3d8bfd", "", 0) +
          card(270, 126, 48, 38, "#2da44e", "", 0) +
          '<path d="M246 168 q14 -26 26 -28" stroke="#2da44e" stroke-width="3" fill="none" marker-end="url(#ag)"/>' +
          '<defs><marker id="ag" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#2da44e"/></marker></defs>' +
          kid(56, 130, "#9b8cf0", "smile") +
          bubble(96, 12, 230, 64, ["다 이해했으니", "'완료'로 옮겨야지!"], 74, 104)),
      },
      {
        title: "막히면 '도움 요청'을 눌러요",
        text: "어려우면 '도움 요청'을 눌러요. 선생님 화면에 바로 보여서 선생님이 도와주러 와요.",
        svg: frame("#fff0ef",
          kid(70, 128, "#ffb347", "worry", true) +
          '<rect x="20" y="60" width="74" height="26" rx="13" fill="#e5534b"/>' +
          '<text x="57" y="78" font-size="13" font-weight="800" text-anchor="middle" fill="#fff">도움 필요</text>' +
          teacher(262, 120) +
          '<rect x="176" y="168" width="70" height="46" rx="6" fill="#2b2f36"/>' +
          '<rect x="182" y="174" width="58" height="34" rx="3" fill="#fff"/>' +
          '<rect x="188" y="182" width="30" height="6" rx="3" fill="#e5534b"/><rect x="188" y="194" width="44" height="6" rx="3" fill="#d6dbe2"/>' +
          '<circle cx="236" cy="178" r="6" fill="#e5534b"/>' +
          bubble(118, 12, 212, 64, [nick + josa + "가 막혔구나,", "같이 해 보자!"], 248, 92, "alert")),
      },
    ];
  }

  var WORDS = [
    { word: "개념 카드", teacher: "개념", mean: "배울 것 하나를 담은 카드예요.", ex: "분수의 곱셈, 조선 후기 사회 변화" },
    { word: "교과 · 영역", teacher: "", mean: "카드가 사는 동네예요. 교과 안에 영역이라는 작은 묶음이 있어요.", ex: "수학 › 수와 연산" },
    { word: "큰 생각", teacher: "핵심 아이디어", mean: "이 카드를 왜 배우는지 알려 주는 큰 이야기예요. 같은 영역의 카드들은 큰 생각이 같아요.", ex: "수와 계산은 생활 속 문제를 푸는 데 쓰인다" },
    { word: "먼저 알면 좋은 개념", teacher: "선수 개념", mean: "이 카드 전에 해 두면 훨씬 쉬워지는 카드예요. 노란 글씨로 알려 줘요.", ex: "분수의 곱셈 전에 약분·통분" },
    { word: "다음에 도전할 개념", teacher: "후속 개념", mean: "이 카드를 끝내면 이어서 해 볼 수 있는 카드예요.", ex: "약수 다음에 약분·통분" },
    { word: "이해했는지 확인하는 방법", teacher: "평가 방법", mean: "내가 잘 알게 됐는지 보여 주는 방법이에요. 골라서 해 볼 수 있어요.", ex: "퀴즈, 발표, 실험 보고서" },
  ];

  var STATES = [
    { key: "planned", word: "예정", mean: "하기로 정했어요" },
    { key: "learning", word: "학습 중", mean: "지금 하고 있어요" },
    { key: "stuck", word: "도움 필요", mean: "막혔어요, 손 들기!" },
    { key: "done", word: "완료", mean: "스스로 이해했어요" },
  ];

  function comicHtml(name) {
    return '<div class="comic">' + panels(name).map(function (p, i) {
      return '<figure class="panel-c"><div class="cut">' + p.svg + '<span class="no">' + (i + 1) + "</span></div>" +
        "<figcaption><b>" + esc(p.title) + "</b><span>" + esc(p.text) + "</span></figcaption></figure>";
    }).join("") + "</div>";
  }

  function glossaryHtml(showTeacherWord) {
    return '<div class="words">' + WORDS.map(function (w) {
      return '<div class="word"><b>' + esc(w.word) + "</b>" +
        (showTeacherWord && w.teacher ? '<small>선생님 말: ' + esc(w.teacher) + "</small>" : "") +
        "<p>" + esc(w.mean) + '</p><p class="ex">예: ' + esc(w.ex) + "</p></div>";
    }).join("") + "</div>" +
      '<div class="states">' + STATES.map(function (s, i) {
        return (i ? '<span class="arrow" aria-hidden="true">→</span>' : "") +
          '<div class="state"><span class="badge st-' + s.key + '">' + esc(s.word) + "</span><small>" + esc(s.mean) + "</small></div>";
      }).join("") + "</div>" +
      '<p class="hint">도움 필요에서 다시 해 보고 싶으면 "다시 해볼래요"를 눌러 학습 중으로 돌아가요.</p>';
  }

  // 개념 만화(comic.html)에서도 같은 캐릭터를 쓰도록 내보낸다
  window.Guide = { comicHtml: comicHtml, glossaryHtml: glossaryHtml, kid: kid, teacher: teacher };
})();
