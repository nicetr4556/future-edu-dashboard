// QR 코드 그리기 도우미 (js/vendor/qrcode.js 사용)
// 개념 만화 주소: comic.html?c=개념ID
(function () {
  var BASE = "https://nicetr4556.github.io/future-edu-dashboard/";

  function comicUrl(id) { return BASE + "comic.html?c=" + id; }

  // 검은 칸을 하나의 path로 그린 SVG 문자열을 돌려준다 (인쇄해도 선명함)
  function qrSvg(text, ecc) {
    var qr = qrcode(0, ecc || "L");
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount(), q = 2, d = "";
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) d += "M" + (c + q) + " " + (r + q) + "h1v1h-1z";
      }
    }
    var s = n + q * 2;
    return '<svg class="qr" viewBox="0 0 ' + s + " " + s + '" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">' +
      '<rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  window.QR = { BASE: BASE, comicUrl: comicUrl, svg: qrSvg };
})();
