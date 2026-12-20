const $ = (id) => document.getElementById(id);
const canvas = $("preview");
const ctx = canvas.getContext("2d");

// gif.js のワーカーは別のサイトからは読めないため、
// 中身を取得して同じサイト内のURL（blob）にしてから使います。
const WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.1.12/gif.worker.js";
let workerBlobUrl = null;

let img = null;          // 読み込んだ画像
let currentEffect = null; // 選ばれた動き
let animId = null;
let resultUrl = null;     // 作成したGIFのURL

// 指示ボタン（チップ）を作る
EFFECTS.forEach((effect) => {
  const b = document.createElement("button");
  b.textContent = effect.name;
  b.className = "chip";
  b.addEventListener("click", () => {
    $("command").value = effect.name;
    run();
  });
  $("chips").appendChild(b);
});

// 画像の読み込み
$("file").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const image = new Image();
  image.onload = () => {
    img = image;
    // 表示サイズは最大400pxに縮める（GIFを軽くするため）
    const s = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.round(img.naturalWidth * s);
    canvas.height = Math.round(img.naturalHeight * s);
    startPreview();
    setStatus("画像を読み込みました。動きの指示を入力してください。");
  };
  image.src = URL.createObjectURL(file);
});

// 設定の数字を表示
$("speed").addEventListener("input", (e) => ($("speedValue").textContent = e.target.value + "ms"));
$("frames").addEventListener("input", (e) => ($("framesValue").textContent = e.target.value));

$("run").addEventListener("click", run);
$("command").addEventListener("keydown", (e) => {
  if (e.key === "Enter") run();
});

function setStatus(text) {
  $("status").textContent = text;
}

// 指示を読んで、プレビューとGIF作成を行う
function run() {
  if (!img) {
    setStatus("先に画像を選んでください。");
    return;
  }
  const text = $("command").value.trim();
  const effect = findEffect(text);
  if (!effect) {
    setStatus("その指示はまだ対応していません。対応している指示：" + EFFECTS.map((e) => e.name).join("、"));
    return;
  }
  currentEffect = effect;
  startPreview();
  makeGif(effect);
}

// プレビューを繰り返し再生する
function startPreview() {
  cancelAnimationFrame(animId);
  const loopMs = 1500;
  const start = performance.now();
  const frame = (now) => {
    if (currentEffect) {
      const t = ((now - start) % loopMs) / loopMs;
      currentEffect.draw(ctx, img, canvas.width, canvas.height, t);
    } else {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    animId = requestAnimationFrame(frame);
  };
  animId = requestAnimationFrame(frame);
}

async function getWorkerUrl() {
  if (!workerBlobUrl) {
    const text = await (await fetch(WORKER_URL)).text();
    workerBlobUrl = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  }
  return workerBlobUrl;
}

// GIFを作成してダウンロードリンクを出す
async function makeGif(effect) {
  const frames = Number($("frames").value);
  const delay = Number($("speed").value);
  const button = $("run");

  button.disabled = true;
  $("download").classList.add("hidden");
  $("result").classList.add("hidden");
  setStatus("GIFを作っています…");

  try {
    const workerScript = await getWorkerUrl();
    const gif = new GIF({
      workers: 2,
      quality: 10,
      width: canvas.width,
      height: canvas.height,
      workerScript,
    });

    const work = document.createElement("canvas");
    work.width = canvas.width;
    work.height = canvas.height;
    const wctx = work.getContext("2d");

    for (let i = 0; i < frames; i++) {
      effect.draw(wctx, img, work.width, work.height, i / frames);
      gif.addFrame(work, { copy: true, delay });
    }

    gif.on("progress", (p) => setStatus(`GIFを作っています… ${Math.round(p * 100)}%`));
    gif.on("finished", (blob) => {
      // 前に作ったGIFのURLは解放する
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(blob);

      // 作成したGIFを表示する
      const result = $("result");
      result.src = resultUrl;
      result.classList.remove("hidden");

      // ダウンロードボタンを表示する（ファイル名は日時入り）
      const link = $("download");
      link.href = resultUrl;
      link.download = `gif-${effect.name}-${Date.now()}.gif`;
      link.classList.remove("hidden");

      setStatus("できました！下のボタンでダウンロードできます。");
      button.disabled = false;
    });
    gif.render();
  } catch (err) {
    console.error(err);
    setStatus("作成に失敗しました。インターネット接続を確認して、もう一度お試しください。");
    button.disabled = false;
  }
}
