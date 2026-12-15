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
  constructor(props){ super(props); this.state = { open: {} }; }
  renderVals() {
    const o = this.state.open;
    return {
      o_tr: o.tr === true, s_tr: o.tr ? 'true' : 'false', pm_tr: o.tr ? '−' : '+', tg_tr: () => this.setState({ open: Object.assign({}, o, { tr: !o.tr }) }),
      o_bx: o.bx === true, s_bx: o.bx ? 'true' : 'false', pm_bx: o.bx ? '−' : '+', tg_bx: () => this.setState({ open: Object.assign({}, o, { bx: !o.bx }) }),
      o_rc: o.rc === true, s_rc: o.rc ? 'true' : 'false', pm_rc: o.rc ? '−' : '+', tg_rc: () => this.setState({ open: Object.assign({}, o, { rc: !o.rc }) }),
      o_md: o.md === true, s_md: o.md ? 'true' : 'false', pm_md: o.md ? '−' : '+', tg_md: () => this.setState({ open: Object.assign({}, o, { md: !o.md }) })
    };
  }
}
var TPL = ["<section data-sb-hero class=\"p-hero\"><div class=\"wrap in\">\n  <div>\n    <p class=\"lbl\" style=\"margin:0\">料金</p>\n    <h1 class=\"serif\">続けるときの費用も、<br>先にお伝えします。</h1>\n    <p class=\"s\">表示はすべて税込。メニューはそれぞれ独立していて、一つだけでも使えます。</p>\n  </div>\n  <div class=\"trial\" id=\"cat-trial\" data-track-section=\"pricing_trial\" data-experiment-id=\"REV-EXP-2026-001\" data-experiment-variant=\"control\" data-experiment-surface=\"pricing_trial\">\n    <p class=\"k\">はじめての方へ｜初回体験</p>\n    <p class=\"v\"><b class=\"num\">¥3,300</b><span>3メニュー共通・入会金なし</span></p>\n    <ul>\n      <li><img src=\"/assets/images/sub-v2/i05.webp\" alt=\"\"><b>トレーニング</b><span class=\"m num\">60<small>分</small></span></li>\n      <li><img src=\"/assets/images/sub-v2/i01.webp\" alt=\"\"><b>ボクシング</b><span class=\"m num\">50<small>分</small></span></li>\n      <li><img src=\"/assets/images/sub-v2/i03.webp\" alt=\"\"><b>リカバリー</b><span class=\"m num\">45<small>分</small></span></li>\n    </ul>\n    <p class=\"note\" style=\"margin:12px 0 0\">各 ¥3,300（税込）／入会金不要。予約枠はいずれも60分です。最新の内容は予約画面でご確認ください。体験のあと、入会を強制することはありません。</p>\n    <div class=\"acts\"><a class=\"btn btn-dark\" href=\"https://cl.gyms.jp/t/CC2237480443/?utm_source=website&amp;utm_medium=referral&amp;utm_campaign=trial&amp;utm_content=pricing_trial\" data-track=\"reserve_click\" data-placement=\"pricing_trial\" rel=\"noopener noreferrer\" target=\"_blank\">初回体験を予約する →</a><a class=\"btn btn-ghost\" href=\"https://lin.ee/UXE0bLd\" data-track=\"line_click\" data-placement=\"pricing_hero\" target=\"_blank\" rel=\"noopener\">どれが合うかLINEで相談</a></div>\n  </div>\n</div></section>", "<nav class=\"chips\" aria-label=\"メニュー\"><div class=\"in\"><a href=\"#cat-training\"><img src=\"/assets/images/sub-v2/i05.webp\" alt=\"\">トレーニング</a><a href=\"#cat-boxing\"><img src=\"/assets/images/sub-v2/i01.webp\" alt=\"\">ボクシング</a><a href=\"#cat-recovery\"><img src=\"/assets/images/sub-v2/i03.webp\" alt=\"\">リカバリー</a><a href=\"#cat-design\"><img src=\"/assets/images/sub-v2/i04.webp\" alt=\"\">メニュー作成</a></div></nav>", "<section class=\"menu\" id=\"cat-training\"><div class=\"wrap in\">\n  <div><div class=\"hd\"><img src=\"/assets/images/sub-v2/i05.webp\" alt=\"\"><h2>トレーニング</h2></div><p class=\"one\">マンツーマン・月額制。目的と、その日の状態に合わせて続けます。</p><a class=\"go\" href=\"/trainer.html\">トレーナーの考え方を見る →</a></div>\n  <div>\n    <div class=\"rows\"><div class=\"row\"><div class=\"l\"><b>月2回</b><span>1回あたり ¥8,800</span></div><div class=\"r\"><b class=\"num\">¥17,600</b><small>／月</small></div></div><div class=\"row rec\"><div class=\"l\"><b>月4回<span class=\"pill\" style=\"display:inline-block\">推奨</span></b><span>1回あたり ¥7,700</span></div><div class=\"r\"><b class=\"num\">¥30,800</b><small>／月</small></div></div></div>\n    <p class=\"sub\">ほかに</p><div class=\"rows\" style=\"margin-top:8px\"><div class=\"row\"><div class=\"l\"><b>入会金</b><span>月額契約の方のみ・初回のみ。姿勢分析・ボディスキャン・体組成測定・カウンセリング・個別プログラム設計を含みます</span></div><div class=\"r\"><b class=\"num\">¥22,000</b></div></div><div class=\"row\"><div class=\"l\"><b>食事アドバイス</b><span>月額プランご契約の方のオプション</span></div><div class=\"r\"><b class=\"num\">¥4,400</b><small>／月</small></div></div></div>\n    <button class=\"more\" type=\"button\" onClick=\"{{ tg_tr }}\" aria-expanded=\"{{ s_tr }}\">有効期限・条件を見る<i aria-hidden=\"true\">{{ pm_tr }}</i></button>\n    <sc-if value=\"{{ o_tr }}\" hint-placeholder-val=\"{{ false }}\"><ul class=\"cond\"><li>食事アドバイスだけのお申し込みはできません。月額プランの終了とともに終了します。</li></ul></sc-if>\n  </div>\n</div></section>", "<section class=\"menu\" id=\"cat-boxing\"><div class=\"wrap in\">\n  <div><div class=\"hd\"><img src=\"/assets/images/sub-v2/i01.webp\" alt=\"\"><h2>ボクシング</h2></div><p class=\"one\">元プロの代表トレーナーとマンツーマン。入会金はかかりません。</p><a class=\"go\" href=\"/#service\">ボクシングについて見る →</a></div>\n  <div>\n    <div class=\"rows\"><div class=\"row\"><div class=\"l\"><b>5回券</b><span>1回あたり ¥5,940</span></div><div class=\"r\"><b class=\"num\">¥29,700</b></div></div><div class=\"row\"><div class=\"l\"><b>10回券</b><span>1回あたり ¥5,500</span></div><div class=\"r\"><b class=\"num\">¥55,000</b></div></div></div>\n    \n    <button class=\"more\" type=\"button\" onClick=\"{{ tg_bx }}\" aria-expanded=\"{{ s_bx }}\">有効期限・条件を見る<i aria-hidden=\"true\">{{ pm_bx }}</i></button>\n    <sc-if value=\"{{ o_bx }}\" hint-placeholder-val=\"{{ false }}\"><ul class=\"cond\"><li>5回券は購入日から6か月、10回券は1年有効です。</li><li>グローブ・バンテージは無料で貸し出します。</li></ul></sc-if>\n  </div>\n</div></section>", "<section class=\"menu\" id=\"cat-recovery\"><div class=\"wrap in\">\n  <div><div class=\"hd\"><img src=\"/assets/images/sub-v2/i03.webp\" alt=\"\"><h2>リカバリー</h2></div><p class=\"one\">酸素ルーム＋DENBA Health。服を着たまま。トレーニングの契約なしで使えます。</p><a class=\"go\" href=\"/solution.html\">リカバリーについて見る →</a></div>\n  <div>\n    <div class=\"rows\"><div class=\"row\"><div class=\"l\"><b>30分</b><span>都度利用</span></div><div class=\"r\"><b class=\"num\">¥3,300</b></div></div><div class=\"row rec\"><div class=\"l\"><b>60分<span class=\"pill\" style=\"display:inline-block\">推奨</span></b><span>都度利用</span></div><div class=\"r\"><b class=\"num\">¥5,500</b></div></div><div class=\"row\"><div class=\"l\"><b>90分</b><span>都度利用</span></div><div class=\"r\"><b class=\"num\">¥7,700</b></div></div></div>\n    \n    <button class=\"more\" type=\"button\" onClick=\"{{ tg_rc }}\" aria-expanded=\"{{ s_rc }}\">有効期限・条件を見る<i aria-hidden=\"true\">{{ pm_rc }}</i></button>\n    <sc-if value=\"{{ o_rc }}\" hint-placeholder-val=\"{{ false }}\"><ul class=\"cond\"><li>回数券：30分 5回¥14,850／10回¥27,500、60分 5回¥22,000／10回¥38,500、90分 5回¥33,000／10回¥60,500。</li><li>5回券は購入日から3か月、10回券は6か月有効です。入会金はかかりません。</li></ul></sc-if>\n  </div>\n</div></section>", "<section class=\"menu\" id=\"cat-design\"><div class=\"wrap in\">\n  <div><div class=\"hd\"><img src=\"/assets/images/sub-v2/i04.webp\" alt=\"\"><h2>メニュー作成</h2></div><p class=\"one\">目的と今の動きを見て、普段のジムで使えるメニューを一緒に組みます。PDFでお渡しします。</p><a class=\"go\" href=\"https://lin.ee/UXE0bLd\" data-track=\"line_click\" data-placement=\"pricing_menu_design\" target=\"_blank\" rel=\"noopener\">LINEで相談する →</a></div>\n  <div>\n    <div class=\"rows\"><div class=\"row\"><div class=\"l\"><b>初回</b><span>対面90分＋個別プログラム（PDF）</span></div><div class=\"r\"><b class=\"num\">¥18,000</b></div></div><div class=\"row\"><div class=\"l\"><b>継続</b><span>対面60分＋プログラム更新（PDF）。初回を受けた方のみ</span></div><div class=\"r\"><b class=\"num\">¥16,500</b></div></div><div class=\"row\"><div class=\"l\"><b>定期見直し 年4回</b><span>3か月に1回の見直し・LINEサポート付き／1回あたり ¥15,125</span></div><div class=\"r\"><b class=\"num\">¥60,500</b></div></div></div>\n    \n    <button class=\"more\" type=\"button\" onClick=\"{{ tg_md }}\" aria-expanded=\"{{ s_md }}\">有効期限・条件を見る<i aria-hidden=\"true\">{{ pm_md }}</i></button>\n    <sc-if value=\"{{ o_md }}\" hint-placeholder-val=\"{{ false }}\"><ul class=\"cond\"><li>入会金・月会費・自動更新はありません。予約は公式LINEで日時を相談し、スタッフから確定のご案内をお送りします。</li><li>PDFは原則セッション後3営業日以内にお送りします。お支払いは当日店頭で（現金・クレジットカード・PayPay）。</li><li>変更・キャンセルは原則前日23:59までに。PDFをお渡ししたあとの、お客様のご都合による返金はできません。</li><li>定期見直しの年間チケットは購入日または更新日から1年有効。まとめての消化はできず、原則3か月に1回の間隔です。</li></ul></sc-if>\n  </div>\n</div></section>", "<section class=\"common\"><div class=\"wrap\" style=\"max-width:820px\">\n  <p class=\"lbl\" style=\"margin:0\">共通のご案内</p>\n  <ul>\n    <li>表示価格はすべて税込です。「1回あたり」は税込の単価です。</li>\n    <li>メニューは単体でも利用できます。組み合わせは、カウンセリングのときにご相談ください。</li>\n    <li>予約の変更・キャンセル、休会・退会の条件は、会員規約・利用規約と特定商取引法に基づく表記をご確認ください。</li>\n  </ul>\n</div></section>", "<section class=\"cta\" data-sb-hide><div class=\"wrap in\">\n  <p class=\"lbl\" style=\"margin:0;color:#cdb79a\">初回体験</p>\n  <h2 class=\"serif\">自分に合うか、<br>確かめる一回へ。</h2>\n  <p>どのメニューが合うか迷うときは、予約の前にLINEで相談できます。体験のあと、その場で入会を決める必要はありません。</p>\n  <div class=\"acts\"><a class=\"btn btn-light\" href=\"https://cl.gyms.jp/t/CC2237480443/?utm_source=website&amp;utm_medium=referral&amp;utm_campaign=trial&amp;utm_content=pricing_bottom\" data-track=\"reserve_click\" data-placement=\"pricing_bottom\" rel=\"noopener noreferrer\" target=\"_blank\">初回体験を予約する →</a><a class=\"btn btn-ghost-l\" href=\"https://lin.ee/UXE0bLd\" data-track=\"line_click\" data-placement=\"pricing_bottom\" target=\"_blank\" rel=\"noopener\">LINEで相談する</a></div>\n</div></section>"];
if (typeof module !== 'undefined') { module.exports = { prerender: function(){ return DCLite.prerender(Component, TPL); } }; }
else { var r = document.querySelector('[data-dc-root]'); if (r) DCLite.boot(Component, TPL, r); }
})();
