// 紹介動画: 押されたときだけ YouTube のプレーヤーを読み込む。スクリプトが動かないときは YouTube のページへのリンクのまま
document.addEventListener("click", function (e) {
  var a = e.target.closest ? e.target.closest("a.vplay") : null;
  if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  var f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + a.dataset.id + "?autoplay=1&rel=0&playsinline=1";
  f.title = a.dataset.title;
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin"; // これがないと「エラー 153」で再生できないことがある
  f.className = "vframe";
  a.replaceWith(f);
  f.focus();
});
