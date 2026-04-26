/* ==========================================================================
   1. ОСНОВНАЯ ЧАСТЬ (КАТАЛОГ И ГЛАВНАЯ СТРАНИЦА)
   ========================================================================== */
import {
  getProperties,
  deleteProperty,
  updatePropertyStatus,
  isFavorite,
  toggleFavorite,
} from "./storage.js";
import { formatPrice, formatDate } from "./utils.js";
import { kazakhstanRegions } from "./locations.js";

document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("propertyGrid");
  const searchInput = document.getElementById("searchInput");
  const filterType = document.getElementById("filterType");

  if (grid && searchInput && filterType) {
    let currentPage = 1;
    const cardsPerPage = 9;

    const prevPageBtn = document.getElementById("prevPageBtn");
    const nextPageBtn = document.getElementById("nextPageBtn");
    const pageInfo = document.getElementById("pageInfo");
    const catalogWrapper = document.getElementById("catalogWrapper");

    const updatePaginationUI = (totalPages) => {
      if (!prevPageBtn || !nextPageBtn || !pageInfo) return;

      const paginationWrapper = document.getElementById("paginationWrapper");
      if (totalPages <= 1) {
        if (paginationWrapper) paginationWrapper.style.display = "none";
      } else {
        if (paginationWrapper) paginationWrapper.style.display = "flex";

        pageInfo.innerHTML = '<div class="pagination-numbers"></div>';
        const numbersContainer = pageInfo.querySelector(".pagination-numbers");

        for (let i = 1; i <= totalPages; i++) {
          const btn = document.createElement("button");
          btn.className = `page-number-btn ${i === currentPage ? "active" : ""}`;
          btn.textContent = i;
          btn.addEventListener("click", () => {
            renderFilteredCards(i);
            window.scrollTo({
              top:
                document.querySelector(".catalog-search-section").offsetTop -
                20,
              behavior: "smooth",
            });
          });
          numbersContainer.appendChild(btn);
        }

        if (currentPage === 1) {
          prevPageBtn.classList.add("disabled");
          prevPageBtn.disabled = true;
        } else {
          prevPageBtn.classList.remove("disabled");
          prevPageBtn.disabled = false;
        }

        if (currentPage === totalPages) {
          nextPageBtn.classList.add("disabled");
          nextPageBtn.disabled = true;
        } else {
          nextPageBtn.classList.remove("disabled");
          nextPageBtn.disabled = false;
        }
      }
    };

    const urlParams = new URLSearchParams(window.location.search);
    const typeParam = urlParams.get("type");
    if (
      typeParam &&
      (typeParam === "Продажа" || typeParam === "Аренда") &&
      filterType
    ) {
      filterType.value = typeParam;
    }
    const searchParam = urlParams.get("search");
    if (searchParam) {
      searchInput.value = searchParam;
    }

    const filterRooms = document.getElementById("filterRooms");

    const priceMin = document.getElementById("priceMin");
    const priceMax = document.getElementById("priceMax");
    const areaMin = document.getElementById("areaMin");
    const areaMax = document.getElementById("areaMax");

    const filterRegion = document.getElementById("filterRegion");
    const filterCity = document.getElementById("filterCity");

    if (filterRegion && typeof kazakhstanRegions !== "undefined") {
      for (const r in kazakhstanRegions) {
        const opt = document.createElement("option");
        opt.value = r;
        opt.textContent = r;
        filterRegion.appendChild(opt);
      }

      filterRegion.addEventListener("change", (e) => {
        const selectedRegion = e.target.value;
        filterCity.innerHTML = '<option value="all">Любой город</option>';

        const majorCities = ["г. Астана", "г. Алматы", "г. Шымкент"];
        const cityGroup = filterCity.closest(".filter-group");

        if (majorCities.includes(selectedRegion)) {
          if (cityGroup) cityGroup.style.visibility = "hidden";
          filterCity.value = "all";
        } else {
          if (cityGroup) cityGroup.style.visibility = "visible";
          if (selectedRegion !== "all" && kazakhstanRegions[selectedRegion]) {
            for (const c in kazakhstanRegions[selectedRegion]) {
              const opt = document.createElement("option");
              opt.value = c;
              opt.textContent = c;
              filterCity.appendChild(opt);
            }
          }
        }
      });
    }

    const roomsParam = urlParams.get("rooms");
    if (roomsParam && filterRooms) filterRooms.value = roomsParam;

    const pMinParam = urlParams.get("priceMin");
    if (pMinParam && priceMin) priceMin.value = pMinParam;

    const pMaxParam = urlParams.get("priceMax");
    if (pMaxParam && priceMax) priceMax.value = pMaxParam;

    const aMinParam = urlParams.get("areaMin");
    if (aMinParam && areaMin) areaMin.value = aMinParam;

    const aMaxParam = urlParams.get("areaMax");
    if (aMaxParam && areaMax) areaMax.value = aMaxParam;

    const regionParam = urlParams.get("region");
    if (regionParam && filterRegion) {
      filterRegion.value = regionParam;

      const event = new Event("change");
      filterRegion.dispatchEvent(event);

      const cityParam = urlParams.get("city");
      if (cityParam && filterCity) {
        filterCity.value = cityParam;
      }
    }

    const renderFilteredCards = (page = 1) => {
      const data = getProperties();
      grid.innerHTML = "";

      const q = searchInput ? searchInput.value.toLowerCase() : "";
      const t = filterType ? filterType.value : "all";
      const r = filterRooms ? filterRooms.value : "all";

      const pMin = priceMin && priceMin.value ? Number(priceMin.value) : 0;
      const pMax =
        priceMax && priceMax.value ? Number(priceMax.value) : Infinity;

      const aMin = areaMin && areaMin.value ? Number(areaMin.value) : 0;
      const aMax = areaMax && areaMax.value ? Number(areaMax.value) : Infinity;

      const rgn = filterRegion ? filterRegion.value : "all";
      const cty = filterCity ? filterCity.value : "all";

      const filtered = data.filter((item) => {
        const matchesSearch =
          item.title.toLowerCase().includes(q) ||
          (item.city && item.city.toLowerCase().includes(q)) ||
          (item.district && item.district.toLowerCase().includes(q));
        const matchesType = t === "all" || item.type === t;

        const matchesPrice = item.price >= pMin && item.price <= pMax;

        let matchesRooms = true;
        if (r === "1") matchesRooms = item.rooms === 1;
        if (r === "2") matchesRooms = item.rooms === 2;
        if (r === "3") matchesRooms = item.rooms === 3;
        if (r === "4+") matchesRooms = item.rooms >= 4;

        const itemArea = item.area || 0;
        const matchesArea = itemArea >= aMin && itemArea <= aMax;

        const matchesRegion = rgn === "all" || item.region === rgn;
        const matchesCity = cty === "all" || item.city === cty;

        return (
          matchesSearch &&
          matchesType &&
          matchesPrice &&
          matchesRooms &&
          matchesArea &&
          matchesRegion &&
          matchesCity
        );
      });

      if (filtered.length === 0) {
        grid.innerHTML =
          '<p class="empty-state" style="grid-column: 1/-1; text-align: center; color: var(--text-muted); margin-top: 40px;">Объектов не найдено</p>';
        updatePaginationUI(0);
        return;
      }

      const totalPages = Math.ceil(filtered.length / cardsPerPage);
      if (page < 1) page = 1;
      if (page > totalPages) page = totalPages;
      currentPage = page;

      const startIndex = (currentPage - 1) * cardsPerPage;
      const endIndex = startIndex + cardsPerPage;
      const pageData = filtered.slice(startIndex, endIndex);

      pageData.forEach((item) => {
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
        const area = item.area || rooms * 25 + Math.floor(Math.random() * 20);

        card.innerHTML = `
                    <div class="catalog-card-img-wrapper">
                        <img src="${imgSrc}" class="card-img-preview" alt="Фото">
                        <button class="card-favorite ${isFavorite(item.id) ? "is-liked" : ""}" data-id="${item.id}">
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
                        <div class="card-actions-row">
                            <button class="btn btn-danger btn-sm delete-btn" data-id="${item.id}" style="width: 100%;">Удалить</button>
                        </div>
                    </div>
                `;

        card.style.cursor = "pointer";
        card.addEventListener("click", (e) => {
          if (
            !e.target.closest(".card-favorite") &&
            !e.target.closest(".delete-btn")
          ) {
            window.location.href = `details.html?id=${item.id}`;
          }
        });

        grid.appendChild(card);
      });

      updatePaginationUI(totalPages);
    };

    grid.addEventListener("click", (e) => {
      const favBtn = e.target.closest(".card-favorite");
      if (favBtn) {
        e.stopPropagation();
        const id = favBtn.dataset.id;
        const isNowFav = toggleFavorite(id);
        favBtn.classList.toggle("is-liked", isNowFav);
        return;
      }
      if (e.target.classList.contains("delete-btn")) {
        if (confirm("Вы уверены, что хотите удалить этот объект?")) {
          deleteProperty(e.target.dataset.id);
          renderFilteredCards(currentPage);
        }
      }
    });

    if (searchInput)
      searchInput.addEventListener("input", () => renderFilteredCards(1));

    const toggleFiltersBtn = document.getElementById("toggleFiltersBtn");
    const filtersPanel = document.getElementById("filtersPanel");
    const applyFiltersBtn = document.getElementById("applyFiltersBtn");
    const resetFiltersBtn = document.getElementById("resetFiltersBtn");

    if (toggleFiltersBtn && filtersPanel) {
      toggleFiltersBtn.addEventListener("click", () => {
        filtersPanel.style.display =
          filtersPanel.style.display === "none" ? "block" : "none";
      });
    }

    if (applyFiltersBtn) {
      applyFiltersBtn.addEventListener("click", () => renderFilteredCards(1));
    }

    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener("click", () => {
        if (filterType) filterType.value = "all";
        if (filterRooms) filterRooms.value = "all";
        if (priceMin) priceMin.value = "";
        if (priceMax) priceMax.value = "";
        if (areaMin) areaMin.value = "";
        if (areaMax) areaMax.value = "";
        if (filterRegion) {
          filterRegion.value = "all";
          const event = new Event("change");
          filterRegion.dispatchEvent(event);
        }
        if (filterCity) {
          filterCity.value = "all";
          const cityGroup = filterCity.closest(".filter-group");
          if (cityGroup) cityGroup.style.visibility = "visible";
        }
        renderFilteredCards(1);
      });
    }

    if (prevPageBtn) {
      prevPageBtn.addEventListener("click", () => {
        if (currentPage > 1) {
          renderFilteredCards(currentPage - 1);
        }
      });
    }

    if (nextPageBtn) {
      nextPageBtn.addEventListener("click", () => {
        renderFilteredCards(currentPage + 1);
      });
    }

    renderFilteredCards(1);
  }

  const mainSearchInput = document.getElementById("mainSearchInput");
  const mainFiltersBtn = document.getElementById("mainFiltersBtn");
  const mainSearchIcon = document.getElementById("mainSearchIcon");
  const heroFiltersPanel = document.getElementById("heroFiltersPanel");
  const heroSearchSubmitBtn = document.getElementById("heroSearchSubmitBtn");

  const idxRegion = document.getElementById("idxRegion");
  const idxCity = document.getElementById("idxCity");

  if (idxRegion && typeof kazakhstanRegions !== "undefined") {
    for (const r in kazakhstanRegions) {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      idxRegion.appendChild(opt);
    }

    idxRegion.addEventListener("change", (e) => {
      const selectedRegion = e.target.value;
      idxCity.innerHTML = '<option value="all">Любой город</option>';

      const majorCities = ["г. Астана", "г. Алматы", "г. Шымкент"];
      const cityGroup = idxCity.closest(".filter-group");

      if (majorCities.includes(selectedRegion)) {
        if (cityGroup) cityGroup.style.visibility = "hidden";
        idxCity.value = "all";
      } else {
        if (cityGroup) cityGroup.style.visibility = "visible";
        if (selectedRegion !== "all" && kazakhstanRegions[selectedRegion]) {
          for (const c in kazakhstanRegions[selectedRegion]) {
            const opt = document.createElement("option");
            opt.value = c;
            opt.textContent = c;
            idxCity.appendChild(opt);
          }
        }
      }
    });
  }

  const handleMainSearch = () => {
    const query = mainSearchInput ? mainSearchInput.value.trim() : "";
    let url = "catalog.html?";

    if (query) url += `search=${encodeURIComponent(query)}&`;

    if (heroFiltersPanel && heroFiltersPanel.style.display !== "none") {
      const pMin = document.getElementById("idxPriceMin").value;
      const pMax = document.getElementById("idxPriceMax").value;
      const aMin = document.getElementById("idxAreaMin").value;
      const aMax = document.getElementById("idxAreaMax").value;
      const rooms = document.getElementById("idxRooms").value;
      const type = document.getElementById("idxType").value;
      const rgn = document.getElementById("idxRegion")
        ? document.getElementById("idxRegion").value
        : "all";
      const cty = document.getElementById("idxCity")
        ? document.getElementById("idxCity").value
        : "all";

      if (pMin) url += `priceMin=${encodeURIComponent(pMin)}&`;
      if (pMax) url += `priceMax=${encodeURIComponent(pMax)}&`;
      if (aMin) url += `areaMin=${encodeURIComponent(aMin)}&`;
      if (aMax) url += `areaMax=${encodeURIComponent(aMax)}&`;
      if (rooms && rooms !== "all")
        url += `rooms=${encodeURIComponent(rooms)}&`;
      if (type && type !== "all") url += `type=${encodeURIComponent(type)}&`;
      if (rgn && rgn !== "all") url += `region=${encodeURIComponent(rgn)}&`;
      if (cty && cty !== "all") url += `city=${encodeURIComponent(cty)}&`;
    }

    url = url.replace(/[&?]$/, "");
    window.location.href = url;
  };

  if (mainSearchInput) {
    mainSearchInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleMainSearch();
      }
    });
  }

  if (mainFiltersBtn) {
    mainFiltersBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (heroFiltersPanel) {
        heroFiltersPanel.style.display =
          heroFiltersPanel.style.display === "none" ? "block" : "none";
      } else {
        handleMainSearch();
      }
    });
  }

  if (heroSearchSubmitBtn) {
    heroSearchSubmitBtn.addEventListener("click", (e) => {
      e.preventDefault();
      handleMainSearch();
    });
  }

  if (mainSearchIcon) {
    mainSearchIcon.addEventListener("click", (e) => {
      e.preventDefault();
      handleMainSearch();
    });
  }

  const featuredGrid = document.getElementById("featuredGrid");
  if (featuredGrid) {
    const data = getProperties();

    const featured = [...data].reverse().slice(0, 12);

    featuredGrid.innerHTML = "";

    if (featured.length === 0) {
      const sliderControls = document.getElementById("sliderControls");
      if (sliderControls) sliderControls.style.display = "none";
      featuredGrid.innerHTML = `
        <div class="featured-empty-state">
          <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/home.svg" class="featured-empty-icon" alt="no listings">
          <p class="featured-empty-title">Ещё нет объявлений</p>
          <p class="featured-empty-subtitle">Станьте первым — <a href="form.html">добавьте объявление</a></p>
        </div>`;
    } else {
      featured.forEach((item) => {
        const card = document.createElement("div");
        card.className = "card";

        const imgSrc =
          item.images && item.images.length > 0
            ? item.images[0]
            : "https://placehold.co/600x400/f3f4f6/9ca3af?text=Нет+фото";
        const region = item.region || "Алматы";
        const city = item.city || "Алмалинский район";
        const rooms = item.rooms || 1;
        const floorText = item.floor
          ? `${item.floor}/${item.totalFloors || "?"}`
          : "—";
        const area = item.area || rooms * 25 + Math.floor(Math.random() * 20);

        card.innerHTML = `
                    <div class="card-img-wrapper">
                        <img src="${imgSrc}" class="card-img-preview" alt="Фото">
                        <button class="card-favorite ${isFavorite(item.id) ? "is-liked" : ""}" data-id="${item.id}">
                            <img src="https://cdn.jsdelivr.net/npm/lucide-static@0.359.0/icons/heart.svg" alt="favorite">
                        </button>
                    </div>
                    <div class="card-info">
                        <div class="card-header-flex">
                            <h3 class="card-title">${item.title}</h3>
                            <span class="card-price">${formatPrice(item.price)}${item.type === "Аренда" && item.rentPeriod ? " / " + item.rentPeriod : ""}</span>
                        </div>
                        <p class="card-region">${city}, ${region}</p>
                        <div class="card-features">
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
            const id = favBtn.dataset.id;
            const isNowFav = toggleFavorite(id);
            favBtn.classList.toggle("is-liked", isNowFav);
            return;
          }
          window.location.href = `details.html?id=${item.id}`;
        });

        featuredGrid.appendChild(card);
      });

      if (window.innerWidth > 600) {
        initFeaturedSlider();
      }
    }
  }

  function initFeaturedSlider() {
    const grid = document.getElementById("featuredGrid");
    const container = document.querySelector(".featured-slider-container");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    if (!grid || !container || !prevBtn || !nextBtn) return;

    const originalItems = Array.from(grid.children);
    const totalOriginal = originalItems.length;
    if (totalOriginal === 0) return;

    const GAP = 24;
    const VISIBLE = 4;

    if (totalOriginal <= VISIBLE) {
      prevBtn.style.display = "none";
      nextBtn.style.display = "none";
      return;
    }

    for (let i = 0; i < VISIBLE; i++) {
      const cloneEnd = originalItems[i % totalOriginal].cloneNode(true);
      grid.appendChild(cloneEnd);

      const cloneStart =
        originalItems[(totalOriginal - 1 - i) % totalOriginal].cloneNode(true);
      grid.insertBefore(cloneStart, grid.firstChild);
    }

    let currentIndex = VISIBLE;
    let autoSlideInterval;
    let isTransitioning = false;

    const getCardWidth = () => {
      const containerWidth = container.offsetWidth;
      return (containerWidth - GAP * (VISIBLE - 1)) / VISIBLE;
    };

    const setCardWidths = () => {
      const cardW = getCardWidth();
      Array.from(grid.children).forEach((card) => {
        card.style.width = cardW + "px";
      });
    };

    const updateSlider = (animate = true) => {
      const cardW = getCardWidth();
      const offset = currentIndex * (cardW + GAP);
      grid.style.transition = animate
        ? "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)"
        : "none";
      grid.style.transform = `translateX(-${offset}px)`;
    };

    const handleTransitionEnd = () => {
      isTransitioning = false;
      if (currentIndex >= totalOriginal + VISIBLE) {
        currentIndex = VISIBLE;
        updateSlider(false);
      }
      if (currentIndex < VISIBLE) {
        currentIndex = totalOriginal + currentIndex;
        updateSlider(false);
      }
    };

    grid.addEventListener("transitionend", handleTransitionEnd);

    const nextSlide = () => {
      if (isTransitioning) return;
      isTransitioning = true;
      currentIndex++;
      updateSlider(true);
    };

    const prevSlide = () => {
      if (isTransitioning) return;
      isTransitioning = true;
      currentIndex--;
      updateSlider(true);
    };

    const startAutoSlide = () => {
      stopAutoSlide();
      autoSlideInterval = setInterval(nextSlide, 4000);
    };

    const stopAutoSlide = () => {
      if (autoSlideInterval) clearInterval(autoSlideInterval);
    };

    nextBtn.addEventListener("click", () => {
      nextSlide();
      startAutoSlide();
    });
    prevBtn.addEventListener("click", () => {
      prevSlide();
      startAutoSlide();
    });

    grid.addEventListener("mouseenter", stopAutoSlide);
    grid.addEventListener("mouseleave", startAutoSlide);

    window.addEventListener("resize", () => {
      setCardWidths();
      updateSlider(false);
    });

    setCardWidths();
    updateSlider(false);
    startAutoSlide();
  }
});
