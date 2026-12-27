/* 計算の本体。画面と切り離してあるので、node でそのまま試験できる。入力は外へ送らない。 */
(function (root) {
  "use strict";
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function F(n, d) { var g = gcd(n, d) || 1; return { n: n / g, d: d / g }; }
  function mul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function add(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }

  /* 法定相続分。kids: 生きている子の数 / deadKids: 亡くなった子ごとの、その子(孫)の数
     parents: 父母の数 / full・half: 兄弟姉妹(父母が同じ・片方だけ同じ)/ deadFull・deadHalf: 亡くなった兄弟姉妹ごとの、おいめいの数 */
  function souzokubun(o) {
    var out = [], rest = F(1, 1), sp = o.spouse;
    function put(name, share, count) { if (count > 0) out.push({ name: name, share: share, count: count }); }
    var dk = (o.deadKids || []).filter(function (x) { return x > 0; });
    var df = (o.deadFull || []).filter(function (x) { return x > 0; }), dh = (o.deadHalf || []).filter(function (x) { return x > 0; });
    var stocks = o.kids + dk.length, w = 2 * (o.full + df.length) + (o.half + dh.length);
    if (stocks > 0) {
      if (sp) { put("配偶者", F(1, 2), 1); rest = F(1, 2); }
      var one = mul(rest, F(1, stocks));
      put("子", one, o.kids);
      dk.forEach(function (n, i) { put("亡くなった子" + (dk.length > 1 ? (i + 1) : "") + "の子（孫）", mul(one, F(1, n)), n); });
    } else if (o.parents > 0) {
      if (sp) { put("配偶者", F(2, 3), 1); rest = F(1, 3); }
      put("父母", mul(rest, F(1, o.parents)), o.parents);
    } else if (w > 0) {
      if (sp) { put("配偶者", F(3, 4), 1); rest = F(1, 4); }
      put("兄弟姉妹（父母が同じ）", mul(rest, F(2, w)), o.full);
      put("兄弟姉妹（片方の親だけ同じ）", mul(rest, F(1, w)), o.half);
      df.forEach(function (n, i) { put("亡くなった兄弟姉妹（父母が同じ）" + (df.length > 1 ? (i + 1) : "") + "の子", mul(rest, F(2, w * n)), n); });
      dh.forEach(function (n, i) { put("亡くなった兄弟姉妹（片方の親だけ同じ）" + (dh.length > 1 ? (i + 1) : "") + "の子", mul(rest, F(1, w * n)), n); });
    } else if (sp) put("配偶者", F(1, 1), 1);
    var heads = 0, sum = F(0, 1);
    out.forEach(function (r) { heads += r.count; sum = add(sum, mul(r.share, F(r.count, 1))); });
    return { rows: out, heads: heads, sum: sum, kiso: heads ? 30000000 + 6000000 * heads : 0 };
  }

  /* 相続登記の登録免許税。items: [{kind:"land"|"house", value, num, den}] / exempt: 100万円以下の土地の非課税を使うか */
  function menkyozei(items, exempt) {
    var sum = 0, free = [], used = [];
    items.forEach(function (x, i) {
      var v = Math.floor(x.value * x.num / x.den);
      if (exempt && x.kind === "land" && v <= 1000000) free.push(i);
      else { sum += v; used.push(i); }
    });
    if (!used.length) return { base: 0, tax: 0, free: free, used: used, sum: 0 };
    var base = Math.floor(sum / 1000) * 1000;
    if (base < 1000) base = 1000;
    var tax = Math.floor(base * 4 / 1000 / 100) * 100;
    if (tax < 1000) tax = 1000;
    return { sum: sum, base: base, tax: tax, free: free, used: used };
  }

  /* 貸家の減価償却(定額法)。life: 法定耐用年数 / build・start: {y,m}(中古のとき建築年月と、貸し始めた年月) */
  function taiyou(life, used, build, start) {
    if (!used) return { years: life, elapsed: 0 };
    var e = (start.y - build.y) * 12 + (start.m - build.m), full = life * 12, m;
    if (e < 0) return null;
    m = e >= full ? full * 2 / 10 : full - e + e * 2 / 10;
    return { years: Math.max(2, Math.floor(Math.round(m * 10) / 10 / 12)), elapsed: e };
  }
  function rate(years) { return Math.ceil(1000 / years - 1e-9) / 1000; }
  function shokyaku(price, years, start) {
    var r = Math.round(rate(years) * 1000), left = price, rows = [], y = start.y, first = 13 - start.m;
    while (left > 1 && rows.length < 60) {
      var mon = rows.length ? 12 : first, a = Math.ceil(price * r * mon / 12000 - 1e-9);
      if (a > left - 1) a = left - 1;
      left -= a; rows.push({ year: y++, months: mon, amount: a, left: left });
    }
    return { rate: r / 1000, rows: rows };
  }

  /* 家賃の日割り。mode: "real"=その月の日数 / "30" / "31"。kind: "in"=入居日から月末 / "out"=月初から退去日 */
  function hiwari(rent, y, m, d, kind, mode) {
    var dim = new Date(y, m, 0).getDate(), days = kind === "in" ? dim - d + 1 : d, base = mode === "real" ? dim : +mode;
    var use = Math.min(days, base);
    return { dim: dim, days: days, base: base, exact: rent * use / base, floor: use === base ? rent : Math.floor(rent * use / base + 1e-9) };
  }

  /* 印紙税(国税庁 No.7101・7102・7108)。区切りは「以下」 */
  var UP = [[500000000, 1000000000, 5000000000], [60000, 160000, 320000, 480000], [100000, 200000, 400000, 600000]];
  var T = {
    koji: [[1000000, 200, 200], [2000000, 200, 400], [3000000, 500, 1000], [5000000, 1000, 2000], [10000000, 5000, 10000], [50000000, 10000, 20000], [100000000, 30000, 60000]],
    baibai: [[100000, 200, 200], [500000, 200, 400], [1000000, 500, 1000], [5000000, 1000, 2000], [10000000, 5000, 10000], [50000000, 10000, 20000], [100000000, 30000, 60000]]
  };
  function inshi(kind, amount) {
    if (amount < 10000) return { now: 0, base: 0 };
    var t = T[kind], i;
    for (i = 0; i < t.length; i++) if (amount <= t[i][0]) return { now: t[i][1], base: t[i][2] };
    for (i = 0; i < 3; i++) if (amount <= UP[0][i]) return { now: UP[1][i], base: UP[2][i] };
    return { now: UP[1][3], base: UP[2][3] };
  }
  var api = { souzokubun: souzokubun, menkyozei: menkyozei, taiyou: taiyou, rate: rate, shokyaku: shokyaku, hiwari: hiwari, inshi: inshi };
  if (typeof module !== "undefined") module.exports = api;
  root.DogubakoCalc = api;

  /* 画面の共通部品 */
  root.dg = {
    num: function (id) {
      var e = document.getElementById(id), s = (e.value || "").replace(/[０-９．]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[,，、円\s]/g, "");
      if (s === "") return null;
      var man = /^(?:(\d+(?:\.\d+)?)億)?(?:(\d+(?:\.\d+)?)万)?$/.exec(s); if (man) return Math.round((+man[1] || 0) * 100000000 + (+man[2] || 0) * 10000);
      return /^\d+$/.test(s) ? parseInt(s, 10) : NaN;
    },
    yen: function (n) { return n.toLocaleString("ja-JP") + "円"; },
    val: function (id) { return document.getElementById(id).value; },
    show: function (h) { var r = document.getElementById("result"); r.innerHTML = h; r.hidden = false; },
    err: function (t) { root.dg.show('<p class="calc-err">' + t + "</p>"); }
  };
})(typeof window !== "undefined" ? window : globalThis);
