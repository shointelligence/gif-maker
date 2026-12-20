// 動きの定義。t は 0〜1 の値（1周期の進み具合）。
// 1周期がきれいにつながるように、sin や cos を使っています。
const TAU = Math.PI * 2;

// 画像を1コマ分描く共通関数
function paint(ctx, img, w, h, o = {}) {
  const { dx = 0, dy = 0, sx = 1, sy = 1, angle = 0, brightness = 1 } = o;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.filter = brightness === 1 ? "none" : `brightness(${brightness})`;
  ctx.translate(w / 2 + dx, h / 2 + dy);
  ctx.rotate(angle);
  ctx.scale(sx, sy);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = "none";
}

// 横に波打つ動き（帯ごとにずらして描く）
function wave(ctx, img, w, h, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  const strip = 4;
  const k = img.naturalHeight / h;
  for (let y = 0; y < h; y += strip) {
    const dx = w * 0.03 * Math.sin(TAU * (t + y / h));
    ctx.drawImage(img, 0, y * k, img.naturalWidth, strip * k, dx, y, w, strip);
  }
}

// 指示の言葉と動きの対応表。ここに追加すると指示を増やせます。
const EFFECTS = [
  {
    name: "ゆらす",
    keywords: ["揺", "ゆら", "左右"],
    draw: (c, img, w, h, t) => paint(c, img, w, h, { dx: w * 0.04 * Math.sin(TAU * t) }),
  },
  {
    name: "ジャンプ",
    keywords: ["ジャンプ", "跳", "はね", "上下"],
    draw: (c, img, w, h, t) => paint(c, img, w, h, { dy: -h * 0.12 * Math.abs(Math.sin(Math.PI * t)) }),
  },
  {
    name: "ズーム",
    keywords: ["ズーム", "拡大", "近づ"],
    draw: (c, img, w, h, t) => {
      const s = 1 + 0.15 * (1 - Math.cos(TAU * t)) / 2;
      paint(c, img, w, h, { sx: s, sy: s });
    },
  },
  {
    name: "回転",
    keywords: ["回転", "くるくる", "回る"],
    draw: (c, img, w, h, t) => paint(c, img, w, h, { angle: TAU * t }),
  },
  {
    name: "傾く",
    keywords: ["傾", "かたむ", "首"],
    draw: (c, img, w, h, t) => paint(c, img, w, h, { angle: 0.15 * Math.sin(TAU * t) }),
  },
  {
    name: "点滅",
    keywords: ["点滅", "チカチカ", "光"],
    draw: (c, img, w, h, t) => paint(c, img, w, h, { brightness: 0.4 + 0.6 * (1 - Math.cos(TAU * t)) / 2 }),
  },
  {
    name: "ふくらむ",
    keywords: ["膨", "ふくら", "伸び縮", "ぷにぷに"],
    draw: (c, img, w, h, t) => {
      const s = Math.sin(TAU * t);
      paint(c, img, w, h, { sx: 1 + 0.06 * s, sy: 1 - 0.06 * s });
    },
  },
  {
    name: "波",
    keywords: ["波", "うねり"],
    draw: wave,
  },
];

// 入力文から動きを探す（最初に見つかったものを使う）
function findEffect(text) {
  return EFFECTS.find((e) => e.keywords.some((k) => text.includes(k))) || null;
}
