/* 計算プリントを作る。答えは式から計算し、画面にそのまま並べる。 */
(function () {
  "use strict";
  var EN = document.documentElement && document.documentElement.lang === "en";
  function L(ja, en) { return EN ? en : ja; }
  function r(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = r(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var K = {
    a1: [L("1けたのたし算", "Adding 1-digit numbers"), function () { var a = r(1, 9), b = r(1, 9); return [a + " + " + b, a + b]; }],
    s1: [L("1けたのひき算", "Taking away 1-digit numbers"), function () { var a = r(2, 18), b = r(1, Math.min(9, a - 1)); return [a + " − " + b, a - b]; }],
    a2: [L("2けた + 1けた", "2 digits + 1 digit"), function () { var a = r(10, 89), b = r(1, 9); return [a + " + " + b, a + b]; }],
    s2: [L("2けた − 1けた", "2 digits − 1 digit"), function () { var a = r(11, 99), b = r(1, 9); return [a + " − " + b, a - b]; }],
    a22: [L("2けた + 2けた", "2 digits + 2 digits"), function () { var a = r(11, 59), b = r(11, 39); return [a + " + " + b, a + b]; }],
    k: [L("九九", "Times tables"), function () { var a = r(2, 9), b = r(2, 9); return [a + " × " + b, a * b]; }],
    w: [L("わり算", "Division"), function () { var b = r(2, 9), q = r(2, 9); return [b * q + " ÷ " + b, q]; }]
  };
  var H = { "h+": [L("たし算", "Addition"), "+", function (a, b) { return a + b; }], "h-": [L("ひき算", "Subtraction"), "−", function (a, b) { return a - b; }], "hx": [L("かけ算", "Multiplication"), "×", function (a, b) { return a * b; }] };
  function hyaku(t) {
    var top = mix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), left = mix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).map(function (x) { return t === "h-" ? x + 10 : x; });
    return { top: top, left: left };
  }
  function grid(t, g, ans) {
    var h = '<table class="hm' + (ans ? " small" : "") + '"><tr><th>' + H[t][1] + "</th>" + g.top.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr>";
    g.left.forEach(function (a) { h += "<tr><th>" + a + "</th>" + g.top.map(function (b) { return "<td>" + (ans ? H[t][2](a, b) : "") + "</td>"; }).join("") + "</tr>"; });
    return h + "</table>";
  }
  function twenty(t) { var s = {}, o = []; while (o.length < 20) { var p = K[t][1](); if (!s[p[0]]) { s[p[0]] = 1; o.push(p); } } return o; }
  function head(title, total) { return "<h2>" + title + '</h2><p class="blank"><span>' + L("　　月　　日", "Date ____________") + "</span><span>" + L("かかった時間　　　分", "Minutes ______") + "</span><span>" + L("正解　　　/ ", "Score ______ / ") + total + "</span></p>"; }
  window.dgPrint = { K: K, H: H, hyaku: hyaku, twenty: twenty };
  var f = document.getElementById("f"); if (!f) return;
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = document.getElementById("t").value, n = +document.getElementById("n").value, ans = document.getElementById("ans").checked, q = "", a = "", i, g;
    for (i = 1; i <= n; i++) {
      if (H[t]) {
        g = hyaku(t); q += '<section class="sheet">' + head(L("ます目の計算 ", "100 Squares: ") + H[t][0] + L("　その", " ") + i, 100) + grid(t, g) + "</section>";
        a += (i % 2 ? '<section class="sheet"><h2>' + L("こたえ", "Answers") + "</h2>" : "") + "<h3>" + L("その", "Sheet ") + i + "</h3>" + grid(t, g, true) + (i % 2 && i < n ? "" : "</section>");
      } else {
        g = twenty(t); q += '<section class="sheet">' + head(K[t][0] + L("　その", ", sheet ") + i, 20) + '<ol class="q20">' + g.map(function (p) { return "<li><span>" + p[0] + " =</span><i></i></li>"; }).join("") + "</ol></section>";
        a += (i % 4 === 1 ? '<section class="sheet"><h2>' + L("こたえ", "Answers") + "</h2>" : "") + "<h3>" + L("その", "Sheet ") + i + '</h3><ol class="a20">' + g.map(function (p) { return "<li>" + p[1] + "</li>"; }).join("") + "</ol>" + (i % 4 && i < n ? "" : "</section>");
      }
    }
    document.getElementById("sheets").innerHTML = q + (ans ? a : ""); document.getElementById("pr").hidden = false;
  });
  document.getElementById("pr").addEventListener("click", function () { window.print(); });
})();
