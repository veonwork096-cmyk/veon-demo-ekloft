// Ekloft homepage behaviour: mobile menu, active anchor, phone bar after the hero, «Бланк розміру».
// Everything degrades: without JS all content and every link (tel:, Viber, Telegram) still works.


/* ---------- Mobile menu (disclosure) ---------- */
const menuBtn = document.querySelector<HTMLButtonElement>(".site-header__menu");
const menu = document.getElementById("mobile-menu");
if (menuBtn && menu) {
  menuBtn.hidden = false;
  const setOpen = (open: boolean, focusBack = false) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector(".site-header__menu-label")!.textContent = open ? "Закрити" : "Меню";
    menuBtn.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
    menu.hidden = !open;
    document.documentElement.classList.toggle("menu-open", open);
    if (open) menu.querySelector<HTMLElement>("a")?.focus();
    else if (focusBack) menuBtn.focus();
  };
  menuBtn.setAttribute("aria-label", "Відкрити меню");
  menuBtn.addEventListener("click", () => setOpen(menuBtn.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") setOpen(false, true);
  });
  window.matchMedia("(min-width: 60rem)").addEventListener("change", (m) => { if (m.matches) setOpen(false); });
}

/* ---------- Active anchor in the nav ---------- */
const links = new Map<string, HTMLAnchorElement>();
document.querySelectorAll<HTMLAnchorElement>(".site-nav__link").forEach((a) => links.set(a.hash.slice(1), a));
if ("IntersectionObserver" in window && links.size) {
  const visible = new Map<string, number>();
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
    let best = "", score = 0;
    visible.forEach((v, id) => { if (v > score) { score = v; best = id; } });
    links.forEach((a, id) => {
      if (id === best) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }, { rootMargin: "-64px 0px -45% 0px", threshold: [0, 0.15, 0.4, 0.7] });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
}

/* ---------- Phone bar: shows after the hero ---------- */
const bar = document.querySelector<HTMLElement>(".mobile-bar");
const hero = document.getElementById("hero");
if (bar && hero && "IntersectionObserver" in window) {
  bar.classList.add("is-armed");
  new IntersectionObserver(([e]) => {
    bar.classList.toggle("is-shown", !e.isIntersecting);
    document.documentElement.classList.toggle("bar-shown", !e.isIntersecting);
  }, { rootMargin: "0px 0px -40% 0px" }).observe(hero);
}

/* ---------- Бланк розміру ----------
   One explicit rule for sizes: all three empty means «уточню в чаті» (said in the hint and in the message);
   one or two filled, or a wrong value, blocks copying and opening the chat until the field is fixed. */
const sheet = document.querySelector<HTMLElement>("[data-blank]");
if (sheet) {
  const out = sheet.querySelector<HTMLElement>("[data-message]")!;
  const note = sheet.querySelector<HTMLElement>("[data-preview-note]");
  const status = sheet.querySelector<HTMLElement>("[data-status]")!;
  const copyBtn = sheet.querySelector<HTMLButtonElement>("[data-copy]")!;
  const copyLabel = copyBtn.querySelector<HTMLElement>("[data-copy-label]")!;
  copyBtn.hidden = false;

  const DIMS = ["w", "d", "h"] as const;
  const limits: Record<string, [number, number]> = { w: [100, 6000], d: [100, 3000], h: [100, 3000], qty: [1, 1000] };
  const input = (key: string) => sheet.querySelector<HTMLInputElement>(`[data-key="${key}"]`)!;
  const val = (key: string) => {
    if (key === "profile") return sheet.querySelector<HTMLInputElement>('input[name="profile"]:checked')?.value ?? "";
    const el = sheet.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-key="${key}"]`);
    return (el?.value ?? "").trim();
  };
  const dimsEmpty = () => DIMS.every((k) => !val(k));

  // Error text for a field; `strict` also reports what is missing (used when the visitor presses a button).
  const problem = (key: string, strict: boolean): string => {
    const raw = val(key);
    if (!raw) {
      if (!strict) return "";
      if (key === "qty") return "Вкажіть кількість, хоча б 1.";
      return dimsEmpty() ? "" : "Вкажіть і цей розмір або очистіть усі три поля.";
    }
    if (!/^\d+$/.test(raw)) return "Лише цифри, без пробілів і літер.";
    const n = Number(raw);
    const [min, max] = limits[key];
    if (n < min || n > max) return key === "qty" ? `Від ${min} до ${max} шт.` : `Від ${min} до ${max} мм. Більший виріб опишіть у чаті.`;
    return "";
  };
  const show = (key: string, msg: string) => {
    const el = input(key);
    document.getElementById(`${el.id}-err`)!.textContent = msg;
    el.setAttribute("aria-invalid", String(Boolean(msg)));
  };

  const compose = () => {
    const lines = ["Вітаю! Хочу прорахувати виріб під розмір.", `Виріб: ${val("product")}`];
    if (dimsEmpty()) lines.push("Розміри (Ш × Г × В): уточню в чаті");
    else lines.push(`Розміри (Ш × Г × В): ${DIMS.map((k) => (val(k) && !problem(k, false) ? val(k) : "…")).join(" × ")} мм`);
    if (val("profile")) lines.push(`Профіль труби: ${val("profile")}`);
    if (val("ral")) lines.push(`Колір RAL: ${val("ral")}`);
    lines.push(`Кількість: ${val("qty") && !problem("qty", false) ? val("qty") : "…"}`);
    return lines.join("\n");
  };

  const render = () => {
    out.textContent = compose();
    if (!note) return;
    const filled = DIMS.filter((k) => val(k) && !problem(k, false)).length;
    note.hidden = filled === 3;
    note.textContent = filled === 0 ? "Впишіть ширину, глибину й висоту, і вони з’являться в тексті." : "Заповніть усі три розміри або очистіть поля.";
  };
  sheet.addEventListener("input", (e) => {
    const key = (e.target as HTMLElement).dataset.key;
    if (key && key in limits) {
      show(key, problem(key, false));
      if (DIMS.includes(key as (typeof DIMS)[number]) && dimsEmpty()) DIMS.forEach((k) => show(k, ""));
    }
    status.textContent = "";
    render();
  });
  sheet.addEventListener("change", render);
  render();

  // Validate everything before any copy; returns false and focuses the first wrong field.
  const ready = (): boolean => {
    const keys = [...DIMS, "qty"];
    let first: HTMLInputElement | null = null;
    for (const k of keys) {
      const msg = problem(k, true);
      show(k, msg);
      if (msg && !first) first = input(k);
    }
    if (first) {
      status.textContent = "Текст не скопійовано: виправте поле з підказкою.";
      first.focus();
      return false;
    }
    return true;
  };

  const fallbackCopy = (): boolean => {
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(out);
    sel?.removeAllRanges();
    sel?.addRange(range);
    try { return document.execCommand("copy"); } catch { return false; }
  };

  let timer = 0;
  const done = (ok: boolean, where?: string) => {
    window.clearTimeout(timer);
    if (ok) {
      sheet.classList.add("is-copied");
      copyLabel.textContent = "Скопійовано";
      status.textContent = where ? `Текст скопійовано, відкриваємо ${where}: вставте повідомлення в чат.` : "Текст скопійовано. Вставте його в чат Viber чи Telegram.";
      timer = window.setTimeout(() => { sheet.classList.remove("is-copied"); copyLabel.textContent = "Лише скопіювати"; }, 2000);
    } else {
      status.textContent = "Не вдалося скопіювати автоматично. Текст виділено: скопіюйте його вручну.";
      out.focus();
    }
  };

  // Starts the copy inside the click handler (no await before navigation) and reports when it finishes.
  const copyNow = (where?: string) => {
    const text = compose();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true, where), () => done(fallbackCopy(), where));
    } else {
      done(fallbackCopy(), where);
    }
  };

  copyBtn.addEventListener("click", () => { if (ready()) copyNow(); });
  sheet.querySelectorAll<HTMLAnchorElement>("[data-copy-open]").forEach((a) => {
    a.addEventListener("click", (e) => {
      if (!ready()) { e.preventDefault(); return; }
      // The link itself opens the chat (default action, synchronous: Safari and mobile browsers allow it).
      copyNow(a.href.startsWith("viber:") ? "Viber" : "Telegram");
    });
  });
}

export {};
