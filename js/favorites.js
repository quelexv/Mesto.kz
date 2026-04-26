/* ==========================================================================
   СТРАНИЦА ИЗБРАННОГО
   ========================================================================== */
import {
  getProperties,
  getFavorites,
  isFavorite,
  toggleFavorite,
} from "./storage.js";
import { formatPrice } from "./utils.js";

document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("favoritesGrid");
  const emptyState = document.getElementById("favoritesEmpty");
  if (!grid) return;

  function renderFavorites() {
    const favIds = getFavorites();
    const allProperties = getProperties();
    const favorites = allProperties.filter((p) => favIds.includes(p.id));

    grid.innerHTML = "";

    if (favorites.length === 0) {
      grid.style.display = "none";
      if (emptyState) emptyState.style.display = "flex";
      return;
    }

    grid.style.display = "";
    if (emptyState) emptyState.style.display = "none";

    favorites.forEach((item) => {
      const card = document.createElement("div");
      card.className = "catalog-card";

      const imgSrc =
        item.images && item.images.length > 0
          ? item.images[0]
          : "https://placehold.co/600x400/f3f4f6/9ca3af?text=Нет+фото";
      const region = item.region || "Алматы";
      const city = item.city || "Медеуский р-н";
      const districtInfo = item.district ? `, ${item.district}` : "";

      let fullAddress = "";
      if (region.includes(city) || city.includes(region.replace("г. ", ""))) {
        fullAddress = `${region}${districtInfo}`;
      } else {
        fullAddress = `${region}, ${city}${districtInfo}`;
      }
      const rooms = item.rooms || 1;
      const floorText = item.floor
        ? `${item.floor}/${item.totalFloors || "?"}`
        : "—";
      const area = item.area || rooms * 25 + 15;

      card.innerHTML = `
                <div class="catalog-card-img-wrapper">
                    <img src="${imgSrc}" class="card-img-preview" alt="Фото">
                    <button class="card-favorite is-liked" data-id="${item.id}">
                        <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/heart.svg" alt="favorite">
                    </button>
                </div>
                <div class="catalog-card-content">
                    <div class="catalog-card-price">${formatPrice(item.price)}${item.type === "Аренда" && item.rentPeriod ? " / " + item.rentPeriod : ""}</div>
                    <div class="catalog-card-title">${item.title}</div>
                    <div class="catalog-card-address">${fullAddress}</div>
                    <div class="catalog-card-features">
                        <div class="feature-item">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/bed.svg" alt="beds">
                            <span>${rooms} Сп.</span>
                        </div>
                        <div class="feature-item">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/building.svg" alt="floor">
                            <span>${floorText} Эт.</span>
                        </div>
                        <div class="feature-item">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/scaling.svg" alt="area">
                            <span>${area} м²</span>
                        </div>
                    </div>
                </div>
            `;

      card.style.cursor = "pointer";
      card.addEventListener("click", (e) => {
        const favBtn = e.target.closest(".card-favorite");
        if (favBtn) {
          e.stopPropagation();
          toggleFavorite(item.id);
          renderFavorites();
          return;
        }
        window.location.href = `details.html?id=${item.id}`;
      });

      grid.appendChild(card);
    });
  }

  renderFavorites();
});
