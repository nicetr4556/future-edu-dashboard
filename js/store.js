// 데이터 저장소.
// 지금은 브라우저(localStorage)에만 저장합니다. 나중에 서버나 학교 DB로 바꿀 때는
// 이 파일의 함수들만 바꾸면 화면 코드는 그대로 쓸 수 있습니다.
(function () {
  var KEY = "future-edu-dashboard.v1";

  // 학습 상태 정의. 순서가 곧 진행 단계입니다.
  var STATUSES = [
    { key: "planned", label: "예정", desc: "언제 배울지 계획에 넣었어요" },
    { key: "learning", label: "학습 중", desc: "지금 익히고 있어요" },
    { key: "stuck", label: "도움 필요", desc: "막혀서 선생님 도움이 필요해요" },
    { key: "done", label: "완료", desc: "스스로 이해했다고 판단했어요" },
  ];

  var state = null;

  function emptyState() {
    return {
      schema: 1,
      students: [],
      // progress[학생ID][개념ID] = { status, history:[{status, at}], updatedAt, note }
      progress: {},
      // 이후 단계를 위한 자리 (지금은 비어 있음)
      evaluations: [], // 평가·피드백 기록
      artifacts: [], // 학생 산출물
      projects: [], // 학생이 만든 융합 프로젝트
    };
  }

  function seed() {
    var s = emptyState();
    s.students = window.DEMO.students.map(function (x) { return Object.assign({}, x); });
    s.progress = window.DEMO.buildDemoProgress(window.CURRICULUM.concepts, Date.now());
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.schema === 1) { state = parsed; return; }
      }
    } catch (e) { /* 저장소를 못 쓰면 데모 데이터로 시작 */ }
    state = seed();
    save();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 미리보기 등에서 저장 불가 */ }
  }

  var Store = {
    STATUSES: STATUSES,
    statusLabel: function (key) {
      var s = STATUSES.find(function (x) { return x.key === key; });
      return s ? s.label : "";
    },
    students: function () { return state.students; },
    student: function (id) { return state.students.find(function (s) { return s.id === id; }); },
    progressOf: function (studentId) { return state.progress[studentId] || {}; },
    entry: function (studentId, conceptId) { return (state.progress[studentId] || {})[conceptId]; },

    // 개념을 내 계획에 넣거나 상태를 바꿉니다. status가 null이면 계획에서 뺍니다.
    setStatus: function (studentId, conceptId, status) {
      var mine = state.progress[studentId] || (state.progress[studentId] = {});
      if (!status) { delete mine[conceptId]; save(); return; }
      var now = Date.now();
      var e = mine[conceptId] || { history: [] };
      if (e.status === status) return;
      e.status = status;
      e.history.push({ status: status, at: now });
      e.updatedAt = now;
      mine[conceptId] = e;
      save();
    },

    setNote: function (studentId, conceptId, note) {
      var e = Store.entry(studentId, conceptId);
      if (!e) return;
      e.note = note;
      save();
    },

    // 학생이 사용법 만화를 봤는지 (처음 들어올 때 한 번 보여 줌)
    seenGuide: function (studentId) { return !!(state.seenGuide || {})[studentId]; },
    markGuideSeen: function (studentId) {
      (state.seenGuide || (state.seenGuide = {}))[studentId] = Date.now();
      save();
    },

    reset: function () { state = seed(); save(); },
    exportJSON: function () { return JSON.stringify(state, null, 2); },
  };

  load();
  window.Store = Store;
})();
