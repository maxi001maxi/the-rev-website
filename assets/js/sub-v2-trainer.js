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
  constructor(props){ super(props); this.state = { exp: 'race', deck: 0, tl: false }; }
  renderVals() {
    const e = this.state.exp;
    const imgs = [
      { src: '/assets/images/sub-v2/coach-smile3.jpg', alt: 'ラックのバーに手をかけて、お客様と話す代表トレーナー', cap: 'その日の内容を、一緒に決める' },
      { src: '/assets/images/sub-v2/coach-smile2.jpg', alt: 'お客様の動きを見ながら声をかける代表トレーナー', cap: '動きを見ながら、声をかける' },
      { src: '/assets/images/sub-v2/coach-smile1.jpg', alt: 'ラック越しに笑顔を見せる代表トレーナー', cap: 'セッション中の一場面' }
    ];
    const d = this.state.deck % 3;
    const at = (k) => imgs[(d + k) % 3];
    const open = this.state.tl;
    return {
      is_race: e === 'race', not_race: e !== 'race',
      is_box: e === 'box', not_box: e !== 'box',
      is_pt: e === 'pt', not_pt: e !== 'pt',
      bar_race: e === 'race' ? 'on' : '', bar_box: e === 'box' ? 'on' : '', bar_pt: e === 'pt' ? 'on' : '',
      cls_race: e === 'race' ? 'on' : '', cls_box: e === 'box' ? 'on' : '', cls_pt: e === 'pt' ? 'on' : '',
      pos: ['race','box','pt'].indexOf(e) + 1,
      prev: () => { const k = ['race','box','pt']; this.setState({ exp: k[(k.indexOf(e) + 2) % 3] }); },
      nextx: () => { const k = ['race','box','pt']; this.setState({ exp: k[(k.indexOf(e) + 1) % 3] }); },
      ap_race: e === 'race' ? 'true' : 'false', ap_box: e === 'box' ? 'true' : 'false', ap_pt: e === 'pt' ? 'true' : 'false',
      pick_race: () => this.setState({ exp: 'race' }),
      pick_box: () => this.setState({ exp: 'box' }),
      pick_pt: () => this.setState({ exp: 'pt' }),
      img0: at(0).src, alt0: at(0).alt, cap0: at(0).cap, img1: at(1).src, img2: at(2).src,
      t1: 'rotate(3deg) translate(10px,6px)', t2: 'rotate(-3.5deg) translate(-6px,10px)',
      d0: d === 0 ? 'on' : '', d1: d === 1 ? 'on' : '', d2: d === 2 ? 'on' : '',
      next: () => this.setState({ deck: this.state.deck + 1 }),
      tlNote: open ? 'すべての年を表示しています。' : '主な出来事だけを表示しています。', tlOpen: open, tlOpenStr: open ? 'true' : 'false', pm: open ? '−' : '+', tlLabel: open ? '主な出来事だけにする' : 'すべての年を見る（＋4）',
      toggleTl: () => this.setState({ tl: !open })
    };
  }
}
var TPL = ["<section data-sb-hero class=\"t-hero\"><div class=\"wrap\"><div class=\"g2\">\n  <div>\n    <p class=\"lbl\" style=\"margin:0\">代表トレーナー</p>\n    <h1 class=\"serif\">追い込むだけが、<br>正解ではない。</h1>\n    <p class=\"t-lead\">競技で身体を追い込んできたからこそ、いまは「その日にどこまでやるか」を一緒に決めています。</p>\n    <p class=\"t-name\"><b class=\"serif\">服部 真騎士</b><span>THE REV. 代表トレーナー</span></p>\n  </div>\n  <div>\n    <div class=\"deck\">\n      <button class=\"card\" type=\"button\" onClick=\"{{ next }}\" aria-label=\"次の写真\" style=\"transform:{{ t2 }};z-index:1\"><img src=\"{{ img2 }}\" alt=\"\"></button>\n      <button class=\"card\" type=\"button\" onClick=\"{{ next }}\" aria-label=\"次の写真\" style=\"transform:{{ t1 }};z-index:2\"><img src=\"{{ img1 }}\" alt=\"\"></button>\n      <button class=\"card\" type=\"button\" onClick=\"{{ next }}\" aria-label=\"次の写真\" style=\"transform:rotate(0deg);z-index:3\"><img src=\"{{ img0 }}\" alt=\"{{ alt0 }}\"></button>\n    </div>\n    <div class=\"deck-cap\"><span>{{ cap0 }}</span><span class=\"dots\"><i class=\"{{ d0 }}\"></i><i class=\"{{ d1 }}\"></i><i class=\"{{ d2 }}\"></i></span></div>\n  </div>\n</div>\n<div class=\"stats\">\n  <div><b class=\"num\">10<small>戦</small></b><span>プロボクシング<br>通算</span></div>\n  <div><b class=\"num\">5,000</b><span>個人指導の<br>セッション（約）</span></div>\n  <div><b class=\"serif asia\">アジア</b><span>ロードレース<br>選手権 出場</span></div>\n</div>\n</div></section>", "<section class=\"philo\"><div class=\"wrap in\">\n  <div><p class=\"lbl\" style=\"margin:0 0 14px;color:#cdb79a\">指導の考え方</p></div>\n  <div>\n    <p class=\"intro\">ロードレースでもボクシングでも、自分の身体をかなり追い込んで結果を求めてきました。でも、追い込めば勝てるなら、必死で練習している選手はみんな勝てるはずです。実際には、そうではありませんでした。</p>\n    <h2 class=\"serif\"><span>何をやるのか。</span><span>どうやるのか。</span><span>その日の状態で、<br class=\"sp\">どこまでやるのか。</span></h2>\n    <p class=\"intro\">必要なときは、しっかり負荷をかける。でも、頑張らせること自体を目的にはしない。</p>\n  </div>\n</div></section>", "<section class=\"exp\" id=\"career\"><div class=\"wrap\">\n  <p class=\"lbl\" style=\"margin:0\">競技から、指導へ</p>\n  <h2 class=\"serif\">三つの経験が、<br>いまの指導に<br class=\"sp\">つながっている。</h2>\n  <div class=\"spx\">\n    <div class=\"bars\" role=\"group\" aria-label=\"経験を選ぶ\"><button type=\"button\" class=\"{{ bar_race }}\" onClick=\"{{ pick_race }}\" aria-label=\"ロードレース\" aria-pressed=\"{{ ap_race }}\"><i></i><span><em class=\"num\">01</em>ロードレース</span></button><button type=\"button\" class=\"{{ bar_box }}\" onClick=\"{{ pick_box }}\" aria-label=\"ボクシング\" aria-pressed=\"{{ ap_box }}\"><i></i><span><em class=\"num\">02</em>ボクシング</span></button><button type=\"button\" class=\"{{ bar_pt }}\" onClick=\"{{ pick_pt }}\" aria-label=\"パーソナル\" aria-pressed=\"{{ ap_pt }}\"><i></i><span><em class=\"num\">03</em>パーソナル</span></button></div>\n    <sc-if value=\"{{ is_race }}\" hint-placeholder-val=\"{{ true }}\">\n  <div class=\"stage\">\n    <img src=\"/assets/images/sub-v2/career-racing.jpg\" alt=\"二輪ロードレースでの競技風景\">\n    <div class=\"ov\"><span class=\"no num\">01</span><h3 class=\"serif\">怖さを我慢して、<br>速くなる競技ではない。</h3></div>\n  </div>\n  <div class=\"xbody\"><p class=\"body\">身体の使い方、疲労、集中力、マシン、その日の状態。その都度、どこまで行くのか、何を変えるのかを判断します。国内のサーキットから、アジアロードレース選手権へ。</p><p class=\"now\"><b>いまの指導では</b>決めたメニューをただこなすのではなく、動きと疲れを見て、その日の内容を変える。</p></div>\n</sc-if><sc-if value=\"{{ is_box }}\" hint-placeholder-val=\"{{ false }}\">\n  <div class=\"stage\">\n    <img src=\"/assets/images/sub-v2/career-boxing.jpg\" alt=\"プロボクシングでの競技風景\">\n    <div class=\"ov\"><span class=\"no num\">02</span><h3 class=\"serif\">自分にできた方法を、<br>そのまま人に押しつけない。</h3></div>\n  </div>\n  <div class=\"xbody\"><p class=\"body\">競技では、厳しい練習や減量を経験してきました。でも、自分が耐えられた方法が、すべての人に合うわけではありません。</p><p class=\"now\"><b>いまの指導では</b>「まだいける」も「今日はここまで」も、どちらも判断する。それがトレーナーの役割。</p></div>\n</sc-if><sc-if value=\"{{ is_pt }}\" hint-placeholder-val=\"{{ false }}\">\n  <div class=\"stage\">\n    <img src=\"/assets/images/sub-v2/trainer-top.jpg\" alt=\"セッション中の一場面\">\n    <div class=\"ov\"><span class=\"no num\">03</span><h3 class=\"serif\">同じ人でも、<br>毎回同じ状態ではない。</h3></div>\n  </div>\n  <div class=\"xbody\"><p class=\"body\">競技と並行して、これまで約5,000セッションを担当してきました。同じ目的でも同じ身体の人はいないし、同じ人でも、仕事・睡眠・疲れで状態は毎回変わります。</p><p class=\"now\"><b>いまの指導では</b>決められたメニューを最後までこなすより、その日に必要な内容を考える。</p></div>\n</sc-if>\n    <div class=\"navx\"><button type=\"button\" onClick=\"{{ prev }}\" aria-label=\"前の経験\">←</button><span class=\"num\">{{ pos }} / 3</span><button type=\"button\" onClick=\"{{ nextx }}\" aria-label=\"次の経験\">→</button></div>\n  </div>\n  <div class=\"pcx\"><div class=\"xp {{ cls_race }}\">\n  <img src=\"/assets/images/sub-v2/career-racing.jpg\" alt=\"二輪ロードレースでの競技風景\">\n  <button type=\"button\" class=\"hit\" onClick=\"{{ pick_race }}\" aria-label=\"ロードレースを見る\"></button>\n  <div class=\"closed\"><span class=\"no num\">01</span><span class=\"vt\">ロードレース</span></div>\n  <sc-if value=\"{{ is_race }}\" hint-placeholder-val=\"{{ true }}\"><div class=\"open\"><span class=\"no num\">01　<b>ロードレース</b></span><h3 class=\"serif\">怖さを我慢して、<br>速くなる競技ではない。</h3><p>身体の使い方、疲労、集中力、マシン、その日の状態。その都度、どこまで行くのか、何を変えるのかを判断します。国内のサーキットから、アジアロードレース選手権へ。</p><p class=\"now2\"><b>いまの指導では</b>決めたメニューをただこなすのではなく、動きと疲れを見て、その日の内容を変える。</p></div></sc-if>\n</div><div class=\"xp {{ cls_box }}\">\n  <img src=\"/assets/images/sub-v2/career-boxing.jpg\" alt=\"プロボクシングでの競技風景\">\n  <button type=\"button\" class=\"hit\" onClick=\"{{ pick_box }}\" aria-label=\"ボクシングを見る\"></button>\n  <div class=\"closed\"><span class=\"no num\">02</span><span class=\"vt\">ボクシング</span></div>\n  <sc-if value=\"{{ is_box }}\" hint-placeholder-val=\"{{ false }}\"><div class=\"open\"><span class=\"no num\">02　<b>ボクシング</b></span><h3 class=\"serif\">自分にできた方法を、<br>そのまま人に押しつけない。</h3><p>競技では、厳しい練習や減量を経験してきました。でも、自分が耐えられた方法が、すべての人に合うわけではありません。</p><p class=\"now2\"><b>いまの指導では</b>「まだいける」も「今日はここまで」も、どちらも判断する。それがトレーナーの役割。</p></div></sc-if>\n</div><div class=\"xp {{ cls_pt }}\">\n  <img src=\"/assets/images/sub-v2/trainer-top.jpg\" alt=\"セッション中の一場面\">\n  <button type=\"button\" class=\"hit\" onClick=\"{{ pick_pt }}\" aria-label=\"パーソナルを見る\"></button>\n  <div class=\"closed\"><span class=\"no num\">03</span><span class=\"vt\">パーソナル</span></div>\n  <sc-if value=\"{{ is_pt }}\" hint-placeholder-val=\"{{ false }}\"><div class=\"open\"><span class=\"no num\">03　<b>パーソナル</b></span><h3 class=\"serif\">同じ人でも、<br>毎回同じ状態ではない。</h3><p>競技と並行して、これまで約5,000セッションを担当してきました。同じ目的でも同じ身体の人はいないし、同じ人でも、仕事・睡眠・疲れで状態は毎回変わります。</p><p class=\"now2\"><b>いまの指導では</b>決められたメニューを最後までこなすより、その日に必要な内容を考える。</p></div></sc-if>\n</div></div>\n</div></section>", "<section class=\"see\"><div class=\"wrap\"><div class=\"g2\">\n  <div class=\"art\"><img src=\"/assets/images/sub-v2/i04.webp\" alt=\"\"><img src=\"/assets/images/sub-v2/i05.webp\" alt=\"\"></div>\n  <div>\n    <p class=\"lbl\" style=\"margin:0\">セッションで見ること</p>\n    <h2 class=\"serif\">聞いて、見て、確かめて、<br>負荷を選ぶ。</h2>\n    <ol class=\"steps\">\n      <li><span class=\"n num\">01</span><h3>目的を聞く</h3><p>何を変えたいのか。どんな自分でいたいのか。まず言葉にするところから。</p></li>\n      <li><span class=\"n num\">02</span><h3>今日の状態を聞く</h3><p>仕事、睡眠、疲れ、体調。今日の身体に無理のない入口を探します。</p></li>\n      <li><span class=\"n num\">03</span><h3>動きを見る</h3><p>実際に動いてもらい、フォームや身体の使い方から考えます。見えたことは断定せず、本人の感覚と照らし合わせます。</p></li>\n      <li><span class=\"n num\">04</span><h3>負荷を選ぶ</h3><p>しっかり頑張る日も、内容を調整する日も。その日に必要な強度を選びます。</p></li>\n    </ol>\n  </div>\n</div></div></section>", "<section class=\"hist\" id=\"history\"><div class=\"wrap\"><div class=\"g2\">\n  <div>\n    <p class=\"lbl\" style=\"margin:0\">競技実績と年表</p>\n    <h2 class=\"serif\">指導の背景にある、<br>これまでの道。</h2>\n    <p class=\"note\" style=\"margin:16px 0 0\">{{ tlNote }}</p>\n  </div>\n  <div>\n    <ol class=\"tline\"><sc-if value=\"{{ tlOpen }}\" hint-placeholder-val=\"{{ false }}\"><li class=\"minor\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2002</span><div><h3>ポケットバイクとの出会い</h3><p>2002〜03年ごろ、3歳で父の影響からバイクに乗り始める。</p></div></li></sc-if><sc-if value=\"{{ tlOpen }}\" hint-placeholder-val=\"{{ false }}\"><li class=\"minor\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2015</span><div><h3>国内レースと、<br class=\"sp\">高校ボクシング</h3><p>KTM RCカップのオートポリス開幕戦でクラス優勝。高校のボクシング部にも所属。</p></div></li></sc-if><li class=\"key\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2016</span><div><h3>アジアロードレース選手権へ</h3><p>スズキ・アジアン・チャレンジに正規メンバーとして参戦。鈴鹿ラウンドで3位表彰台。</p></div></li><li class=\"key\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2017</span><div><h3>インターハイ ピン級 ベスト8</h3><p>同じ年、出光アジア・タレント・カップでタイ・カタール・鈴鹿を転戦。</p></div></li><sc-if value=\"{{ tlOpen }}\" hint-placeholder-val=\"{{ false }}\"><li class=\"minor\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2018</span><div><h3>競技職への挑戦</h3><p>2018〜19年ごろ、オートレーサー試験は3次、ボートレーサー養成所試験は最終まで。合格には届かなかった。</p></div></li></sc-if><sc-if value=\"{{ tlOpen }}\" hint-placeholder-val=\"{{ false }}\"><li class=\"minor\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2019</span><div><h3>もてぎST150 優勝</h3><p>第2戦をポールポジションから優勝。12月、プロのボクシングジムへ。</p></div></li></sc-if><li class=\"key\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2021</span><div><h3>プロボクサーとしてデビュー</h3><p>奈良のジム所属でプロデビュー。並行してパーソナルトレーナーとして勤務。</p></div></li><li class=\"key\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2022</span><div><h3>西日本ミニマム級<wbr>新人王 <span style=\"white-space:nowrap\">決勝進出</span></h3><p>プロ通算10戦 3勝（2KO/TKO）6敗1分（2021〜24年）。</p></div></li><li class=\"key\"><span class=\"dot\" aria-hidden=\"true\"></span><span class=\"y num\">2026</span><div><h3>THE REV. 開業</h3><p>7月、奈良・新大宮で代表トレーナーとして活動を始める。</p></div></li></ol>\n    <button class=\"tmore\" type=\"button\" onClick=\"{{ toggleTl }}\" aria-expanded=\"{{ tlOpenStr }}\"><span class=\"pm\" aria-hidden=\"true\">{{ pm }}</span>{{ tlLabel }}</button>\n  </div>\n</div></div></section>", "<div class=\"wrap\" style=\"padding-top:8px;padding-bottom:56px\"><a class=\"rec\" href=\"/solution.html\"><span>鍛える時間の、その先まで。トレーニングのあとに休む時間も、身体づくりの一部と考えています。</span><i aria-hidden=\"true\">→</i></a></div>", "<section class=\"cta\" data-sb-hide><div class=\"wrap in\">\n  <div>\n    <p class=\"lbl\" style=\"margin:0 0 18px;color:#cdb79a\">初回体験</p>\n    <h2 class=\"serif\">誰かと同じ身体ではなく、<br>あなたの身体を見る。</h2>\n    <p>運動経験にかかわらず、その日の状態に合わせて進めます。初回体験は ¥3,300（税込・3メニュー共通）。体験のあと、入会を強制することはありません。</p>\n    <div class=\"acts\">\n      <a class=\"btn btn-light\" href=\"https://cl.gyms.jp/t/CC2237480443/?utm_source=website&amp;utm_medium=referral&amp;utm_campaign=trial&amp;utm_content=trainer_bottom\" data-track=\"reserve_click\" data-placement=\"trainer_bottom\" rel=\"noopener noreferrer\" target=\"_blank\">初回体験を予約する →</a>\n      <a class=\"btn btn-ghost-l\" href=\"https://lin.ee/UXE0bLd\" data-track=\"line_click\" data-placement=\"trainer_bottom\" target=\"_blank\" rel=\"noopener\">LINEで相談する</a>\n    </div>\n  </div>\n  <div class=\"sign\">\n    <img src=\"/assets/images/sub-v2/trainer-portrait.jpg\" alt=\"\">\n    <p class=\"who\" style=\"margin:0\"><b class=\"serif\">服部 真騎士</b>THE REV. 代表トレーナー</p>\n  </div>\n</div></section>"];
if (typeof module !== 'undefined') { module.exports = { prerender: function(){ return DCLite.prerender(Component, TPL); } }; }
else { var r = document.querySelector('[data-dc-root]'); if (r) DCLite.boot(Component, TPL, r); }
})();
