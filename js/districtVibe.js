/* ==========================================================================
   МОДУЛЬ "ЖИЗНЬ РАЙОНА"
   Симуляция городской среды на основе параметров объекта.
   Все расчёты — клиентская бизнес-логика, без сторонних API.
   ========================================================================== */

const DISTRICT_CLASSIFICATION = {
  "г. Алматы": {
    "Алмалинский": "центр",
    "Медеуский": "центр",
    "Бостандыкский": "центр",
    "Ауэзовский": "спальный",
    "Жетысуский": "спальный",
    "Турксибский": "спальный",
    "Алатауский": "окраина",
    "Наурызбайский": "окраина",
  },
  "г. Астана": {
    "Есиль": "центр",
    "Алматы": "центр",
    "Сарыарка": "спальный",
    "Байконур": "спальный",
    "Нура": "окраина",
  },
  "г. Шымкент": {
    "Аль-Фарабийский": "центр",
    "Абайский": "центр",
    "Енбекшинский": "спальный",
    "Каратауский": "спальный",
    "Туран": "окраина",
  },
  "Карагандинская область": {
    "Казыбек би": "центр",
    "Алихана Бокейханова": "спальный",
  },
  "Актюбинская область": {
    "Астана": "центр",
    "Алматы": "спальный",
  },
};

const CITY_DENSITY = {
  "Алматы": 3200, "Астана": 1500, "Шымкент": 1200,
  "Караганда": 900, "Актобе": 700, "Павлодар": 650,
  "Семей": 600, "Атырау": 580, "Костанай": 550,
  "Кызылорда": 520, "Тараз": 500, "Петропавловск": 480,
  "Актау": 460, "Кокшетау": 440, "Талдыкорган": 420,
  "Экибастуз": 400, "Туркестан": 380, "Темиртау": 360,
  "Рудный": 340, "Жезказган": 320, "Конаев": 500,
  "Балхаш": 300, "Риддер": 280,
};

const TYPE_MULTIPLIER = { "центр": 1.8, "спальный": 1.2, "окраина": 0.6 };

const LARGE_CITIES = ["Алматы", "Астана", "Шымкент"];
const MEDIUM_CITIES = [
  "Караганда", "Актобе", "Павлодар", "Семей", "Атырау",
  "Костанай", "Кызылорда", "Тараз", "Петропавловск", "Актау",
  "Кокшетау", "Талдыкорган", "Темиртау", "Рудный", "Экибастуз",
  "Жезказган", "Туркестан", "Балхаш", "Риддер", "Конаев",
];

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function getDistrictType(region, district) {
  const regionMap = DISTRICT_CLASSIFICATION[region];
  if (regionMap && regionMap[district]) return regionMap[district];
  return "спальный";
}

function getInfraTags(city, districtType, id) {
  const h = hash(id || "x");
  const large = LARGE_CITIES.includes(city);
  const medium = MEDIUM_CITIES.includes(city);
  const tags = [];

  if (districtType === "центр") {
    tags.push("рядом магистраль");
    if (large || medium) tags.push("торговый центр");
    if (h % 3 !== 0) tags.push("школа");
  } else if (districtType === "спальный") {
    tags.push("школа");
    if (large || h % 2 === 0) tags.push("парк");
    if (h % 4 === 0) tags.push("закрытый двор");
    if (medium && h % 3 === 0) tags.push("рядом магистраль");
  } else {
    tags.push("парк");
    tags.push("закрытый двор");
    if (h % 5 === 0) tags.push("школа");
  }
  return tags;
}

function calcDensity(city, districtType) {
  const base = CITY_DENSITY[city] || 400;
  return Math.round(base * (TYPE_MULTIPLIER[districtType] || 1));
}

function densityLabel(d) {
  if (d > 3000) return "Высокая плотность";
  if (d > 1500) return "Плотная застройка";
  if (d > 500)  return "Средняя плотность";
  return "Малонаселённый";
}

function calcTraffic(districtType) {
  const now = new Date();
  const t = now.getHours() * 60 + now.getMinutes();
  const seed = now.getDate() % 3;
  let base;

  if ((t >= 450 && t <= 570) || (t >= 1050 && t <= 1170)) {
    base = 8 + seed % 3;                         
  } else if (t > 570 && t < 1050) {
    base = 4 + seed % 3;                          // день: 4-6
  } else {
    base = seed % 3;                              // ночь: 0-2
  }

  if (districtType === "центр")   base += 1 + (seed % 2);
  if (districtType === "окраина") base -= 1;

  return Math.max(0, Math.min(10, Math.round(base)));
}

function trafficLabel(level) {
  if (level <= 2) return { text: "Свободно",             color: "#22c55e" };
  if (level <= 4) return { text: "Небольшие пробки",     color: "#84cc16" };
  if (level <= 6) return { text: "Затруднённое движение", color: "#eab308" };
  if (level <= 8) return { text: "Серьёзные пробки",     color: "#f97316" };
  return              { text: "Час пик",               color: "#ef4444" };
}

function calcNoise(infraTags) {
  const hour = new Date().getHours();
  const isDay = hour >= 7 && hour < 22;
  let noise = isDay ? 40 : 25;

  infraTags.forEach((tag) => {
    if (tag === "рядом магистраль")  noise += 15;
    if (tag === "школа" && isDay)    noise += 10;
    if (tag === "торговый центр" && isDay) noise += 12;
    if (tag === "парк")             noise -= 5;
    if (tag === "закрытый двор")    noise -= 10;
  });

  return Math.max(15, Math.min(90, noise));
}

function noiseLabel(db) {
  if (db < 30) return { text: "Тишина",        color: "#22c55e" };
  if (db < 45) return { text: "Спокойно",      color: "#84cc16" };
  if (db < 55) return { text: "Умеренный шум", color: "#eab308" };
  if (db < 70) return { text: "Шумно",         color: "#f97316" };
  return           { text: "Очень шумно",  color: "#ef4444" };
}

export function generateVibeHTML(property) {
  const region  = property.region  || "";
  const city    = property.city    || "";
  const district = property.district || "";

  const dType   = getDistrictType(region, district);
  const tags    = getInfraTags(city, dType, property.id);

  const density  = calcDensity(city, dType);
  const traffic  = calcTraffic(dType);
  const noise    = calcNoise(tags);

  const dLabel   = densityLabel(density);
  const tInfo    = trafficLabel(traffic);
  const nInfo    = noiseLabel(noise);

  const now      = new Date();
  const timeStr  = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

  const densityPct = Math.min(100, Math.round((density / 6000) * 100));
  const trafficPct = traffic * 10;
  const noisePct   = Math.min(100, Math.round((noise / 80) * 100));

  let dotsHTML = "";
  for (let i = 1; i <= 10; i++) {
    const active = i <= traffic;
    dotsHTML += `<span class="vibe-dot${active ? " active" : ""}" style="${active ? "background:" + tInfo.color : ""}"></span>`;
  }

  const tagsHTML = tags
    .map((t) => `<span class="vibe-tag">${t}</span>`)
    .join("");

  const districtTypeLabel =
    dType === "центр" ? "Центр города" :
    dType === "окраина" ? "Окраина" : "Спальный район";

  return `
    <div class="vibe-card">
      <div class="vibe-header">
        <div class="vibe-header-left">
          <h3 class="vibe-title">Жизнь района</h3>
          <span class="vibe-subtitle">${districtTypeLabel}</span>
        </div>
        <div class="vibe-live">
          <span class="vibe-live-dot"></span>
          <span class="vibe-live-text">${timeStr}</span>
        </div>
      </div>

      <div class="vibe-metrics">
        <!-- Плотность -->
        <div class="vibe-metric">
          <div class="vibe-metric-top">
            <div class="vibe-metric-label">
              <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/users.svg" alt="density">
              <span>Плотность населения</span>
            </div>
            <span class="vibe-metric-value">${density.toLocaleString("ru-RU")} чел/км²</span>
          </div>
          <div class="vibe-bar"><div class="vibe-bar-fill" style="width:${densityPct}%;background:#6366f1"></div></div>
          <span class="vibe-status" style="color:#6366f1">${dLabel}</span>
        </div>

        <!-- Пробки -->
        <div class="vibe-metric">
          <div class="vibe-metric-top">
            <div class="vibe-metric-label">
              <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/car.svg" alt="traffic">
              <span>Пробки сейчас</span>
            </div>
            <span class="vibe-metric-value" style="color:${tInfo.color}">${traffic}/10</span>
          </div>
          <div class="vibe-dots">${dotsHTML}</div>
          <span class="vibe-status" style="color:${tInfo.color}">${tInfo.text}</span>
        </div>

        <!-- Шум -->
        <div class="vibe-metric">
          <div class="vibe-metric-top">
            <div class="vibe-metric-label">
              <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/volume-2.svg" alt="noise">
              <span>Уровень шума</span>
            </div>
            <span class="vibe-metric-value">${noise} дБ</span>
          </div>
          <div class="vibe-bar"><div class="vibe-bar-fill" style="width:${noisePct}%;background:${nInfo.color}"></div></div>
          <span class="vibe-status" style="color:${nInfo.color}">${nInfo.text}</span>
        </div>
      </div>

      <div class="vibe-tags-section">
        <span class="vibe-tags-label">Инфраструктура</span>
        <div class="vibe-tags">${tagsHTML}</div>
      </div>
    </div>`;
}
