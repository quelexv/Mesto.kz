/* ==========================================================================
   1. СТРАНИЦА ДЕТАЛЕЙ
   ========================================================================== */
import {
  getPropertyById,
  saveProperties,
  getProperties,
  isFavorite,
  toggleFavorite,
} from "./storage.js";
import { formatPrice, formatDate, fileToBase64, showToast } from "./utils.js";
import { generateVibeHTML } from "./districtVibe.js";

const container = document.getElementById("detailsContent");
const urlParams = new URLSearchParams(window.location.search);
const propertyId = urlParams.get("id");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");

let currentProperty = getPropertyById(propertyId);
let currentImgIndex = 0;

if (!currentProperty) {
  container.innerHTML =
    '<div class="det-not-found"><h2>Объект не найден</h2><p>Возможно, объявление было удалено.</p><a href="catalog.html" class="btn btn-primary">Вернуться в каталог</a></div>';
} else {
  renderDetails(currentProperty);
}

function renderDetails(data) {
  const hasImages = data.images && data.images.length > 0;
  const mainImg = hasImages
    ? data.images[0]
    : "https://placehold.co/800x500/f3f4f6/9ca3af?text=Нет+фото";
  const totalPhotos = hasImages ? data.images.length : 0;

  const rooms = data.rooms || "—";
  const area = data.area || "—";
  const floorText = data.floor
    ? `${data.floor}/${data.totalFloors || "?"}`
    : "—";
  const contactPhone = data.contacts || "+7 (705) 197-01-06";
  const fullAddress = `${data.title}, ${data.district || ""}${data.district ? ", " : ""}${data.city}`;
  const ownerName = data.ownerName || "Собственник";
  const description = data.description || "Описание не указано.";

  let thumbnailsHTML = "";
  if (hasImages && data.images.length > 1) {
    const thumbs = data.images.slice(1, 3);
    thumbnailsHTML = thumbs
      .map((img, i) => {
        const isLast = i === thumbs.length - 1 && data.images.length > 3;
        return `
                <div class="det-thumb ${isLast ? "det-thumb-overlay" : ""}" data-index="${i + 1}">
                    <img src="${img}" alt="Фото ${i + 2}">
                    ${isLast ? `<div class="det-thumb-count">Все фото (${totalPhotos})</div>` : ""}
                </div>
            `;
      })
      .join("");
  } else {
    thumbnailsHTML = "";
  }

  container.innerHTML = `
        <!-- GALLERY -->
        <div class="det-gallery">
            <div class="det-main-img" id="detMainImg">
                <img src="${mainImg}" alt="Главное фото" id="mainPhoto">
            </div>
            <div class="det-thumbs">
                ${thumbnailsHTML}
            </div>
        </div>

        <!-- Add more photos button — always visible -->
        <div class="det-add-photos-row">
            <label class="det-add-photos-btn">
                <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/plus.svg" alt="add">
                <span>Добавить фото</span>
                <input type="file" id="addPhotosInput" accept="image/*" multiple class="hidden-input">
            </label>
        </div>

        <!-- INFO SECTION -->
        <div class="det-content">
            <div class="det-left">
                <!-- Price + actions -->
                <div class="det-price-row">
                    <h1 class="det-price">${formatPrice(data.price)}${data.type === "Аренда" && data.rentPeriod ? " / " + data.rentPeriod : ""}</h1>
                    <div class="det-actions">
                        <button class="det-action-btn ${isFavorite(data.id) ? "is-liked" : ""}" id="detFavBtn" title="Избранное">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/heart.svg" alt="fav">
                        </button>
                        <button class="det-action-btn" id="detShareBtn" title="Поделиться">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/share-2.svg" alt="share">
                        </button>
                    </div>
                </div>

                <!-- Address -->
                <p class="det-address">${fullAddress}</p>

                <!-- Features -->
                <div class="det-features">
                    <div class="det-feature">
                        <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/bed.svg" alt="rooms">
                        <span>${rooms} Спальни</span>
                    </div>
                    <div class="det-feature">
                        <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/scaling.svg" alt="area">
                        <span>${area} м²</span>
                    </div>
                    <div class="det-feature">
                        <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/building.svg" alt="floor">
                        <span>${floorText} Этаж</span>
                    </div>
                </div>

                <!-- Description -->
                <div class="det-section">
                    <h2 class="det-section-title">Описание</h2>
                    <div class="det-description" id="detDescription">
                        <p>${description}</p>
                    </div>
                    ${description.length > 300 ? `<button class="det-read-more" id="readMoreBtn">Читать далее...</button>` : ""}
                </div>

                <!-- Location -->
                <div class="det-section">
                    <h2 class="det-section-title">Расположение</h2>
                    <div class="det-map">
                        ${
                          data.coords
                            ? `<div style="width: 100%; height: 350px;"><div id="propertyMap" style="width: 100%; height: 100%; border-radius: var(--radius-lg); overflow: hidden; border: 1px solid var(--border);"></div></div>`
                            : `
                        <div class="det-map-placeholder">
                            <div class="det-map-pin">
                                <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/map-pin.svg" alt="pin">
                            </div>
                            <p class="det-map-address">${data.city || "Алматы"}${data.district ? ", " + data.district : ""}</p>
                        </div>
                        `
                        }
                    </div>
                </div>
                
                <!-- Meta -->
                <div class="det-meta-row">
                    <span class="det-meta-item">
                        <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/calendar.svg" alt="date">
                        ${formatDate(data.createdAt)}
                    </span>
                    <span class="det-meta-item det-badge ${data.type === "Продажа" ? "badge-sale" : "badge-rent"}">${data.type}</span>
                    <span class="det-meta-item">${data.isClosed ? "🔒 Завершено" : "✓ Активно"}</span>
                </div>
            </div>

            <!-- RIGHT SIDEBAR — Agent Card + Vibe -->
            <div class="det-right">
                <div class="det-agent-card">
                    <div class="det-agent-avatar">
                        <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/user.svg" alt="avatar">
                    </div>
                    <h3 class="det-agent-name">Собственник</h3>
                    <div class="det-phone-block">
                        <span class="det-phone-label">ПРЯМОЙ НОМЕР АГЕНТА</span>
                        <span class="det-phone-number">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/phone.svg" alt="phone">
                            ${contactPhone}
                        </span>
                    </div>
                </div>
                ${generateVibeHTML(data)}
            </div>
        </div>
    `;

  initEvents(data);
  initPropertyMap(data);
}

function initPropertyMap(data) {
  if (data.coords && typeof ymaps !== "undefined") {
    ymaps.ready(function () {
      const map = new ymaps.Map("propertyMap", {
        center: data.coords,
        zoom: 15,
        controls: ["zoomControl", "fullscreenControl"],
      });

      const placemark = new ymaps.Placemark(
        data.coords,
        {
          balloonContent: data.title,
        },
        {
          preset: "islands#goldDotIcon",
        },
      );

      map.geoObjects.add(placemark);
    });
  }
}

function initEvents(data) {
  const hasImages = data.images && data.images.length > 0;

  const favBtn = document.getElementById("detFavBtn");
  if (favBtn) {
    favBtn.addEventListener("click", () => {
      const isNowFav = toggleFavorite(data.id);
      favBtn.classList.toggle("is-liked", isNowFav);
    });
  }

  const shareBtn = document.getElementById("detShareBtn");
  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Ссылка скопирована!");
      } catch (err) {
        console.error("Failed to copy URL", err);
      }
    });
  }

  const mainImgContainer = document.getElementById("detMainImg");
  if (mainImgContainer && hasImages) {
    mainImgContainer.addEventListener("click", () => {
      currentImgIndex = 0;
      openLightbox(data.images[currentImgIndex]);
    });
  }

  document
    .querySelectorAll(".det-thumb:not(.det-thumb-placeholder)")
    .forEach((thumb) => {
      thumb.addEventListener("click", () => {
        const idx = parseInt(thumb.dataset.index);
        if (!isNaN(idx) && data.images[idx]) {
          currentImgIndex = idx;
          openLightbox(data.images[idx]);
        }
      });
    });

  const readMoreBtn = document.getElementById("readMoreBtn");
  const descEl = document.getElementById("detDescription");
  if (readMoreBtn && descEl) {
    descEl.classList.add("det-desc-collapsed");
    readMoreBtn.addEventListener("click", () => {
      descEl.classList.toggle("det-desc-collapsed");
      readMoreBtn.textContent = descEl.classList.contains("det-desc-collapsed")
        ? "Читать далее..."
        : "Свернуть";
    });
  }

  const addInput = document.getElementById("addPhotosInput");
  if (addInput) {
    addInput.onchange = async (e) => {
      const files = e.target.files;
      const newImages = [];

      for (let file of files) {
        const base64 = await fileToBase64(file);
        newImages.push(base64);
      }
      const allProperties = getProperties();
      const index = allProperties.findIndex((p) => p.id === propertyId);

      if (index !== -1) {
        allProperties[index].images = [
          ...(allProperties[index].images || []),
          ...newImages,
        ];
        saveProperties(allProperties);
        currentProperty = allProperties[index];
        renderDetails(allProperties[index]);
      }
    };
  }
}

function openLightbox(src) {
  lightboxImg.src = src;
  lightbox.classList.add("active");
}

document.querySelector(".lightbox-close").onclick = () =>
  lightbox.classList.remove("active");

const lbDelete = document.getElementById("lbDelete");
if (lbDelete) {
  lbDelete.onclick = (e) => {
    e.stopPropagation();
    if (confirm("Вы уверены, что хотите удалить это фото?")) {
      const allProperties = getProperties();
      const index = allProperties.findIndex((p) => p.id === propertyId);

      if (
        index !== -1 &&
        currentProperty.images &&
        currentProperty.images.length > 0
      ) {
        currentProperty.images.splice(currentImgIndex, 1);
        allProperties[index].images = currentProperty.images;
        saveProperties(allProperties);

        renderDetails(currentProperty);

        if (currentProperty.images.length === 0) {
          lightbox.classList.remove("active");
        } else {
          if (currentImgIndex >= currentProperty.images.length) {
            currentImgIndex = currentProperty.images.length - 1;
          }
          lightboxImg.src = currentProperty.images[currentImgIndex];
        }
      }
    }
  };
}

document.getElementById("lbNext").onclick = () => {
  if (!currentProperty.images || currentProperty.images.length === 0) return;
  currentImgIndex = (currentImgIndex + 1) % currentProperty.images.length;
  lightboxImg.src = currentProperty.images[currentImgIndex];
};

document.getElementById("lbPrev").onclick = () => {
  if (!currentProperty.images || currentProperty.images.length === 0) return;
  currentImgIndex =
    (currentImgIndex - 1 + currentProperty.images.length) %
    currentProperty.images.length;
  lightboxImg.src = currentProperty.images[currentImgIndex];
};

lightbox.onclick = (e) => {
  if (e.target === lightbox) lightbox.classList.remove("active");
};
