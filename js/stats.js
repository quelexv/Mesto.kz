/* ==========================================================================
   1. СТАТИСТИКА 
   ========================================================================== */
import { getProperties } from "./storage.js";
import { formatPrice } from "./utils.js";

const props = getProperties();

function avg(arr) {
  return arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
}

function animateCount(el, target, isPrice = false) {
  if (target === 0) {
    el.textContent = isPrice ? "0 ₸" : "0";
    return;
  }
  let start = 0;
  const step = Math.ceil(target / 60);
  const timer = setInterval(() => {
    start += step;
    if (start >= target) {
      start = target;
      clearInterval(timer);
    }
    el.textContent = isPrice ? formatPrice(Math.round(start)) : start;
  }, 16);
}

const sales = props.filter((p) => p.type === "Продажа");
const totalArea = sales.reduce((s, p) => s + (Number(p.area) || 1), 0);
const totalPrice = sales.reduce((s, p) => s + (Number(p.price) || 0), 0);
const avgSalePriceM2 = totalArea ? Math.round(totalPrice / totalArea) : 0;

window.addEventListener("DOMContentLoaded", () => {
  const totalEl = document.getElementById("totalCount");
  if (totalEl) animateCount(totalEl, props.length);

  const priceEl = document.getElementById("avgSalePrice");
  if (priceEl) animateCount(priceEl, avgSalePriceM2, true);

  const saleEl = document.getElementById("saleCount");
  if (saleEl) animateCount(saleEl, sales.length);

  initChart();

  renderPopularDistricts();
});

function initChart() {
  const ctx = document.getElementById("marketChart");
  if (!ctx) return;

  const roomsGroups = { 1: [], 2: [], 3: [], "4+": [] };
  sales.forEach((p) => {
    const r = String(p.rooms);
    let key = "4+";
    if (r === "1") key = "1";
    else if (r === "2") key = "2";
    else if (r === "3") key = "3";

    const pricePerM2 = (Number(p.price) || 0) / (Number(p.area) || 1);
    roomsGroups[key].push(pricePerM2);
  });

  const labels = ["1 комната", "2 комнаты", "3 комнаты", "4+ комнат"];
  const dataPoints = [
    avg(roomsGroups["1"]) || avgSalePriceM2 || 400000,
    avg(roomsGroups["2"]) || avgSalePriceM2 || 450000,
    avg(roomsGroups["3"]) || avgSalePriceM2 || 500000,
    avg(roomsGroups["4+"]) || avgSalePriceM2 || 550000,
  ].map((v) => Math.round(v));

  const gradient = ctx.getContext("2d").createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, "rgba(197, 163, 103, 0.4)");
  gradient.addColorStop(1, "rgba(197, 163, 103, 0)");

  const data = {
    labels: labels,
    datasets: [
      {
        label: "Средняя цена за м²",
        data: dataPoints,
        borderColor: "#C5A367",
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "#C5A367",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const config = {
    type: "line",
    data: data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#1A1A1B",
          titleFont: { family: "Inter", size: 13 },
          bodyFont: { family: "Inter", size: 14, weight: "bold" },
          padding: 12,
          displayColors: false,
          callbacks: {
            label: function (context) {
              return formatPrice(context.parsed.y) + " / м²";
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false, drawBorder: false },
          ticks: { font: { family: "Inter", size: 12 }, color: "#6b7280" },
        },
        y: {
          display: false,
          min: Math.min(...dataPoints) * 0.9,
        },
      },
      interaction: {
        intersect: false,
        mode: "index",
      },
    },
  };

  new Chart(ctx, config);
}

function renderPopularDistricts() {
  const listEl = document.getElementById("popularDistrictsList");
  if (!listEl) return;

  if (sales.length === 0) {
    listEl.innerHTML =
      '<p style="color: var(--text-muted);">Нет данных для анализа. Добавьте объекты на продажу.</p>';
    return;
  }

  const districtCounts = {};
  sales.forEach((p) => {
    const key = p.region || p.city || "Неизвестно";
    if (!districtCounts[key]) {
      districtCounts[key] = { count: 0, totalPriceM2: 0 };
    }
    districtCounts[key].count++;
    districtCounts[key].totalPriceM2 +=
      (Number(p.price) || 0) / (Number(p.area) || 1);
  });

  const sortedDistricts = Object.entries(districtCounts)
    .map(([name, data]) => ({
      name,
      count: data.count,
      avgPriceM2: Math.round(data.totalPriceM2 / data.count),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const maxCount = sortedDistricts.length > 0 ? sortedDistricts[0].count : 1;

  listEl.innerHTML = sortedDistricts
    .map((d, index) => {
      const width = Math.max(10, Math.round((d.count / maxCount) * 100));
      let badge = "";
      let fillBg = "#C5A367";

      if (index === 0) {
        badge = '<span class="stats-badge badge-orange">Топ спрос</span>';
        fillBg = "#1A1A1B";
      } else if (index === 1) {
        fillBg = "#4A4E51";
      }

      return `
            <div class="stats-district-item">
                <div class="stats-district-head">
                    <div>
                        <h4 class="stats-district-name">${d.name}</h4>
                        <p class="stats-district-price">Средняя цена: ${formatPrice(d.avgPriceM2)}/м²</p>
                    </div>
                    ${badge}
                </div>
                <div class="stats-progress-track">
                    <div class="stats-progress-fill" style="width: ${width}%; background: ${fillBg};"></div>
                </div>
            </div>
        `;
    })
    .join("");
}
