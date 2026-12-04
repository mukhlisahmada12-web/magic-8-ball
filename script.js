(function () {
  // ---------- Light / dark theme ----------
  var root = document.documentElement, themeBtn = document.getElementById("theme");
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function currentTheme() {
    return root.getAttribute("data-theme") || (mq && mq.matches ? "dark" : "light");
  }
  function paintToggle() {
    var dark = currentTheme() === "dark";
    themeBtn.textContent = dark ? "\u2600" : "\u263e";
    themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  }
  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("m8-theme", next); } catch (e) {}
    paintToggle();
  });
  paintToggle();

  // ---------- Ball color ----------
  var presets = [
    ["Classic black", "#0b0b0d"], ["Crimson", "#b3172b"], ["Orange", "#e8710a"], ["Emerald", "#0f8a4f"],
    ["Ocean", "#1565c0"], ["Violet", "#6a2fb5"], ["Pink", "#e0408f"]
  ];
  var swatchBox = document.getElementById("swatches"), custom = document.getElementById("custom");
  function mixWhite(hex, t) {
    var n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return "rgb(" + c.map(function (v) { return Math.round(v + (255 - v) * t); }).join(",") + ")";
  }
  function applyColor(hex, save) {
    root.style.setProperty("--ball-base", hex);
    root.style.setProperty("--ball-mid", mixWhite(hex, 0.08));
    root.style.setProperty("--ball-hi", mixWhite(hex, hex.toLowerCase() === "#0b0b0d" ? 0.27 : 0.38));
    custom.value = hex;
    Array.prototype.forEach.call(swatchBox.children, function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.hex.toLowerCase() === hex.toLowerCase()));
    });
    if (save) { try { localStorage.setItem("m8-ball-color", hex); } catch (e) {} }
  }
  presets.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "swatch"; b.dataset.hex = p[1];
    b.style.background = p[1]; b.title = p[0]; b.setAttribute("aria-label", p[0] + " ball");
    b.addEventListener("click", function () { applyColor(p[1], true); });
    swatchBox.appendChild(b);
  });
  custom.addEventListener("input", function () { applyColor(custom.value, true); });
  var savedColor = null;
  try { savedColor = localStorage.getItem("m8-ball-color"); } catch (e) {}
  applyColor(/^#[0-9a-f]{6}$/i.test(savedColor || "") ? savedColor : presets[0][1], false);

  // Fallback used if answers.json can't be loaded (for example, opening index.html straight from disk).
  var answers = [
    "It is certain", "It is decidedly so", "Without a doubt", "Yes, definitely", "You may rely on it",
    "As I see it, yes", "Most likely", "Outlook good", "Yes", "Signs point to yes",
    "Reply hazy, try again", "Ask again later", "Better not tell you now", "Cannot predict now",
    "Concentrate and ask again", "Don\u2019t count on it", "My reply is no", "My sources say no",
    "Outlook not so good", "Very doubtful"
  ];

  var ball = document.getElementById("ball"), go = document.getElementById("go"), q = document.getElementById("q"),
      ans = document.getElementById("answer"), asked = document.getElementById("asked"), hint = document.getElementById("hint"),
      list = document.getElementById("list"), empty = document.getElementById("empty");
  var busy = false, history = [], last = -1;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  fetch("answers.json")
    .then(function (r) { return r.json(); })
    .then(function (data) { answers = data.answers.map(function (a) { return a.text; }); })
    .catch(function () { /* keep fallback answers */ });

  function pick() {
    var i;
    do { i = Math.floor(Math.random() * answers.length); } while (i === last && answers.length > 1);
    last = i;
    return answers[i];
  }

  function render() {
    list.innerHTML = "";
    history.forEach(function (h) {
      var li = document.createElement("li");
      var left = document.createElement("small"); left.textContent = h.q || "(no question)";
      var right = document.createElement("b"); right.textContent = h.a;
      li.appendChild(left); li.appendChild(right); list.appendChild(li);
    });
    empty.style.display = history.length ? "none" : "block";
  }

  function shake() {
    if (busy) return;
    busy = true;
    var question = q.value.trim();
    ball.classList.remove("revealed", "shake");
    void ball.offsetWidth;
    ball.classList.add("shake");
    hint.textContent = "Shaking\u2026";
    asked.textContent = question;
    var result = pick();
    setTimeout(function () {
      ans.textContent = result;
      ball.classList.add("revealed");
      hint.textContent = "Shake again for a new answer.";
      history.unshift({ q: question, a: result });
      history = history.slice(0, 5);
      render();
      busy = false;
    }, reduce ? 150 : 900);
  }

  ball.addEventListener("click", shake);
  go.addEventListener("click", shake);
  q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); shake(); } });
  render();
})();