/* THE REV. sub-page runtime (lite). Same template + logic as the design canvas.
   Renders {{ var }}, <sc-if value="{{ v }}"> and onClick="{{ fn }}" per top-level section,
   and only replaces the sections whose output changed. */
var DCLite = (function () {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function renderPiece(tpl, vals, i) {
    var h = tpl.replace(/<sc-if\b[^>]*?value="\{\{\s*(\w+)\s*\}\}"[^>]*>([\s\S]*?)<\/sc-if>/g, function (_, k, inner) { return vals[k] ? inner : ''; });
    h = h.replace(/onClick="\{\{\s*(\w+)\s*\}\}"/g, 'data-dc-click="$1"');
    h = h.replace(/\{\{\s*(\w+)\s*\}\}/g, function (_, k) { return vals[k] == null ? '' : esc(vals[k]); });
    return h.replace(/^(\s*<\w+)/, '$1 data-dc-i="' + i + '"');
  }
  function DCLogic(props) { this.props = props || {}; this.state = {}; this._u = null; }
  DCLogic.prototype.setState = function (s) {
    Object.assign(this.state, typeof s === 'function' ? s(this.state) : s);
    if (this._u) this._u();
  };
  function prerender(Component, tpls) {
    var c = new Component({}), v = c.renderVals();
    return tpls.map(function (t, i) { return renderPiece(t, v, i); }).join('\n');
  }
  function boot(Component, tpls, root) {
    var c = new Component({}), last = [], vals = null;
    function update() {
      vals = c.renderVals();
      tpls.forEach(function (t, i) {
        var html = renderPiece(t, vals, i);
        if (last[i] === html) return;
        last[i] = html;
        var old = root.querySelector('[data-dc-i="' + i + '"]');
        var act = document.activeElement, key = act && root.contains(act) && old && old.contains(act) ? act.getAttribute('data-dc-click') : null;
        var tp = document.createElement('template'); tp.innerHTML = html.trim();
        var nu = tp.content.firstElementChild;
        if (old) old.replaceWith(nu); else root.appendChild(nu);
        if (key) { var f = nu.querySelector('[data-dc-click="' + key + '"]'); if (f) f.focus({ preventScroll: true }); }
      });
    }
    c._u = update;
    root.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('[data-dc-click]');
      if (!el || !root.contains(el) || !vals) return;
      var fn = vals[el.getAttribute('data-dc-click')];
      if (typeof fn === 'function') { e.preventDefault(); fn(e); }
    });
    /* first paint came from the server-rendered HTML: record it so unchanged sections stay put */
    vals = c.renderVals();
    tpls.forEach(function (t, i) { last[i] = renderPiece(t, vals, i); });
  }
  return { DCLogic: DCLogic, prerender: prerender, boot: boot, renderPiece: renderPiece };
})();

(function(){
var DCLogic = DCLite.DCLogic;
class Component extends DCLogic {
  renderVals() { return {}; }
}
var TPL = ["<section data-sb-hero class=\"a-hero\">\n  <figure class=\"ph\" style=\"margin:0\"><img src=\"/assets/images/sub-v2/reception-wide.jpg\" alt=\"THE REV.の入口を入ってすぐの受付と、奥のトレーニングフロア\"></figure>\n  <div class=\"tx wrap\">\n    <p class=\"lbl\" style=\"margin:0\">アクセス｜奈良・新大宮</p>\n    <h1 class=\"serif\">新大宮駅から、<br>歩いて約<span class=\"seven\">7</span>分。</h1>\n    <div class=\"acts\">\n      <a class=\"btn btn-dark\" href=\"https://www.google.com/maps/place/THE+REV.+CONDITIONING+LAB./\">Googleマップで開く ↗</a>\n      <a class=\"btn btn-ghost\" href=\"https://maps.app.goo.gl/dB8RCDhf1NPMCBrq6\">お車の方：駐車場側の地図 ↗</a>\n    </div>\n  </div>\n</section>", "<section class=\"info\"><div class=\"wrap in\">\n  <div class=\"blk\"><p class=\"k\">住所</p><p class=\"v\">〒630-8001<br>奈良県奈良市法華寺町126−1 FKビル1F</p><button class=\"copy\" type=\"button\">住所をコピー</button></div>\n  <div class=\"blk\"><p class=\"k\">営業時間</p><div class=\"hours\"><span>火・水・木</span><span class=\"t\">9:00–13:00／15:00–19:00</span><span>土・日</span><span class=\"t\">9:00–13:00／14:00–18:00</span></div></div>\n  <div class=\"blk\"><p class=\"k\">定休日・予約</p><p class=\"v\">月・金曜日<br>完全予約制</p></div>\n</div></section>", "<section class=\"map\" id=\"map\"><div class=\"wrap in\">\n  <div>\n    <p class=\"name\" aria-label=\"THE REV. CONDITIONING LAB.\"><b>THE REV.</b><span>CONDITIONING LAB.</span></p>\n    <p class=\"addr\">奈良県奈良市法華寺町126−1 FKビル1F</p>\n    <p class=\"walk\">建物1階・道路側の入口から</p>\n    <p class=\"note\" style=\"margin:6px 0 0\">近鉄「新大宮」駅から徒歩約7分。自転車・バイク置き場あり。</p>\n  </div>\n  <div class=\"frame\">Googleマップ（実装時に埋め込み）</div>\n</div></section>", "<section class=\"car\" id=\"by-car\"><div class=\"wrap\">\n  <p class=\"lbl\" style=\"margin:0\">お車でお越しの方</p>\n  <h2 class=\"serif\">専用駐車場があります。<br>入り方だけ、先に。</h2>\n  <div class=\"warn\"><p class=\"serif\">国道24号線側からは入れません。<br>川沿いの道路側からお入りください。</p><small>店舗の住所ではなく「駐車場側の地図」で、最後の入り方をご確認ください。満車のときは近くのコインパーキングへ。</small></div>\n  <div class=\"shots\">\n    <div class=\"shot\"><p class=\"n\"><b>1</b>建物脇の開口部を、奥へ</p><figure><img src=\"/assets/images/sub-v2/parking-approach.jpg\" alt=\"川沿いの道路側から見た、THE REV.駐車場の入口\"></figure><p>川沿いの道路から見た駐車場の入口です。</p></div>\n    <div class=\"shot\"><p class=\"n\"><b>2</b>「THE REV.」の区画に停める</p><figure><img src=\"/assets/images/sub-v2/parking-space.jpg\" alt=\"「THE REV.」の表示がある専用駐車スペース\"></figure><p>停めたあとは、FKビル1階・道路側の入口からお入りください。</p></div>\n  </div>\n  <a class=\"btn btn-ghost\" style=\"margin-top:28px\" href=\"https://maps.app.goo.gl/dB8RCDhf1NPMCBrq6\">駐車場側をGoogleマップで見る ↗</a>\n  <p style=\"margin:40px 0 0;font-size:17px;font-weight:700\">方面別のルート</p>\n  <div class=\"routes\">\n    <a href=\"https://www.google.com/maps/dir/JR奈良駅/THE+REV.+CONDITIONING+LAB\"><b>JR奈良駅方面から</b><span>ルートを見る ↗</span></a>\n    <a href=\"https://www.google.com/maps/dir/大和西大寺駅/THE+REV.+CONDITIONING+LAB\"><b>大和西大寺駅方面から</b><span>ルートを見る ↗</span></a>\n    <a href=\"https://www.google.com/maps/dir/高の原駅/THE+REV.+CONDITIONING+LAB\"><b>高の原駅方面から</b><span>ルートを見る ↗</span></a>\n  </div>\n</div></section>", "<section class=\"arrive\"><div class=\"wrap in\">\n  <p class=\"lbl\" style=\"margin:0\">着いたら</p>\n  <ol><li><b>1</b>予約の時間にお越しください</li><li><b>2</b>建物1階・道路側の入口から、そのまま中へ</li><li><b>3</b>迷ったときは、公式LINEへ</li></ol>\n</div></section>", "<section class=\"cta\" data-sb-hide><div class=\"wrap in\">\n  <p class=\"lbl\" style=\"margin:0;color:#cdb79a\">迷ったときは</p>\n  <h2 class=\"serif\">道が分からなければ、<br>LINEで聞いてください。</h2>\n  <p>来る前の不安も、到着してからの「ここで合ってる？」も、公式LINEで受け付けています。</p>\n  <div class=\"acts\"><a class=\"btn btn-line\" href=\"https://lin.ee/UXE0bLd\" data-track=\"line_click\" data-placement=\"access_final\" target=\"_blank\" rel=\"noopener\">LINEで相談する</a><a class=\"btn btn-ghost-l\" href=\"https://cl.gyms.jp/t/CC2237480443/?utm_source=website&amp;utm_medium=referral&amp;utm_campaign=trial&amp;utm_content=access_final\" data-track=\"reserve_click\" data-placement=\"access_final\" rel=\"noopener noreferrer\" target=\"_blank\">初回体験を予約する →</a></div>\n</div></section>"];
if (typeof module !== 'undefined') { module.exports = { prerender: function(){ return DCLite.prerender(Component, TPL); } }; }
else { var r = document.querySelector('[data-dc-root]'); if (r) DCLite.boot(Component, TPL, r); }
})();
