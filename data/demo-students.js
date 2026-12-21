// 가상 학생 데이터 (실제 학생 정보가 아닙니다).
// 처음 열 때, 또는 [데모 데이터 다시 만들기]를 누를 때 이 내용으로 시작합니다.
(function () {
  var NICKS = ["나무", "구름", "바다", "별빛", "햇살", "바람", "새싹", "노을", "무지개", "달빛", "이슬", "들꽃"];

  var students = NICKS.map(function (nick, i) {
    var no = String(i + 1).padStart(2, "0");
    return { id: "S" + no, number: i + 1, name: "가상학생 " + no, nickname: nick };
  });

  // 매번 같은 결과가 나오도록 고정 씨앗 난수를 쓴다.
  function rng(seed) {
    return function () {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }

  function buildDemoProgress(concepts, now) {
    var DAY = 86400000;
    var progress = {};
    students.forEach(function (s, si) {
      var r = rng(si * 7919 + 17);
      var mine = {};
      var doneSet = {};
      // 학생마다 관심 교과가 다르게 보이도록 교과별 가중치를 둔다.
      var favorite = ["KOR", "MAT", "SOC", "SCI", "MOR", "PRA", "ENG", "MUS", "ART", "PE"][si % 10];
      concepts.forEach(function (c) {
        var p = c.subject === favorite ? 0.45 : 0.1;
        if (r() > p) return;
        var prereqDone = c.prerequisites.every(function (id) { return doneSet[id]; });
        var roll = r();
        var status;
        if (roll < 0.55 && prereqDone) status = "done";
        else if (roll < 0.78) status = "learning";
        else if (roll < 0.83) status = "stuck";
        else status = "planned";
        // 학습 중인 개념은 대부분 최근 것이고, 가끔 오래 머무르는 것이 섞이게 한다.
        var daysAgo = status === "learning" && r() > 0.15 ? Math.floor(r() * 6) : Math.floor(r() * 20);
        var at = now - daysAgo * DAY - Math.floor(r() * DAY);
        var history = [{ status: "planned", at: at - 3 * DAY }];
        if (status !== "planned") history.push({ status: "learning", at: at - DAY });
        if (status === "stuck" || status === "done") history.push({ status: status, at: at });
        mine[c.id] = { status: status, history: history, updatedAt: history[history.length - 1].at };
        if (status === "done") doneSet[c.id] = true;
      });
      progress[s.id] = mine;
    });
    return progress;
  }

  window.DEMO = { students: students, buildDemoProgress: buildDemoProgress };
})();
