/* ==========================================================================
   1. ФОРМА ДОБАВЛЕНИЯ ОБЪЕКТА
   ========================================================================== */
import { addProperty } from "./storage.js";
import { generateId, fileToBase64 } from "./utils.js";
import {
  kazakhstanRegions,
  regionCoordinates,
  cityCoordinates,
} from "./locations.js";

const regionContainer = document.getElementById("regionContainer");
const cityGroup = document.getElementById("cityGroup");
const cityContainer = document.getElementById("cityContainer");
const districtGroup = document.getElementById("districtGroup");
const districtContainer = document.getElementById("districtContainer");
let selectedCoords = null;

if (
  regionContainer &&
  cityGroup &&
  cityContainer &&
  districtGroup &&
  districtContainer
) {
  let map, placemark;

  if (typeof ymaps !== "undefined") {
    ymaps.ready(initMap);
  }

  function initMap() {
    const kazakhstanCenter = [48.0196, 66.9237];

    map = new ymaps.Map("map", {
      center: kazakhstanCenter,
      zoom: 5,
      controls: ["zoomControl", "fullscreenControl"],
    });

    map.events.add("click", function (e) {
      selectedCoords = e.get("coords");

      if (placemark) {
        placemark.geometry.setCoordinates(selectedCoords);
      } else {
        placemark = new ymaps.Placemark(
          selectedCoords,
          {},
          {
            preset: "islands#yellowDotIcon",
          },
        );
        map.geoObjects.add(placemark);
      }
    });
  }

  function centerMapTo(coords, zoom) {
    if (!map) return;
    map.setCenter(coords, zoom, {
      duration: 400,
    });
  }

  let regionOptions = '<option value="">Выберите область</option>';
  for (const regionName in kazakhstanRegions) {
    regionOptions += `<option value="${regionName}">${regionName}</option>`;
  }
  document.getElementById("region").innerHTML = regionOptions;

  const regionSelect = document.getElementById("region");

  regionSelect.addEventListener("change", () => {
    const region = regionSelect.value;
    if (region) {
      const regionGeo = regionCoordinates[region];
      if (regionGeo) {
        centerMapTo(regionGeo.center, regionGeo.zoom);
      }

      if (
        region === "г. Алматы" ||
        region === "г. Астана" ||
        region === "г. Шымкент"
      ) {
        cityGroup.style.display = "none";
        const cityName = region.replace("г. ", "");
        cityContainer.innerHTML = `<input type="hidden" id="city" value="${cityName}">`;

        const districts = kazakhstanRegions[region][cityName];
        districtGroup.style.display = "block";
        let districtOptions = '<option value="">Выберите район</option>';
        districts.forEach((d) => {
          districtOptions += `<option value="${d}">${d}</option>`;
        });
        districtContainer.innerHTML = `<select id="district" required>${districtOptions}</select>`;
      } else {
        cityGroup.style.display = "block";
        let cityOptions = '<option value="">Выберите город/поселок</option>';
        for (const cityName in kazakhstanRegions[region]) {
          cityOptions += `<option value="${cityName}">${cityName}</option>`;
        }
        cityContainer.innerHTML = `<select id="city" required>${cityOptions}</select>`;

        districtGroup.style.display = "none";
        districtContainer.innerHTML = `<input type="text" id="district" placeholder="Введите ваш район">`;

        const citySelect = document.getElementById("city");
        citySelect.addEventListener("change", handleCityChange);
      }
    } else {
      cityGroup.style.display = "none";
      districtGroup.style.display = "none";
      cityContainer.innerHTML = `<select id="city"><option value="">Выберите город</option></select>`;
      districtContainer.innerHTML = `<input type="text" id="district" placeholder="Введите ваш район">`;
      centerMapTo([48.0196, 66.9237], 5);
    }
  });

  function handleCityChange(e) {
    const region = document.getElementById("region").value;
    const city = e.target.value;

    if (
      city &&
      city !== "Другой..." &&
      cityCoordinates[region] &&
      cityCoordinates[region][city]
    ) {
      const geo = cityCoordinates[region][city];
      centerMapTo(geo.center, geo.zoom);
    }

    if (
      city &&
      region &&
      kazakhstanRegions[region] &&
      kazakhstanRegions[region][city]
    ) {
      if (city === "Другой...") {
        cityContainer.innerHTML = `<input type="text" id="city" placeholder="Введите название населенного пункта" required>`;
        districtGroup.style.display = "block";
        districtContainer.innerHTML = `<input type="text" id="district" placeholder="Введите ваш район (если есть)">`;
      } else {
        const districts = kazakhstanRegions[region][city];
        if (districts.length > 0) {
          districtGroup.style.display = "block";
          let districtOptions = '<option value="">Выберите район</option>';
          districts.forEach((d) => {
            districtOptions += `<option value="${d}">${d}</option>`;
          });
          districtContainer.innerHTML = `<select id="district" required>${districtOptions}</select>`;
        } else {
          districtGroup.style.display = "none";
          districtContainer.innerHTML = `<input type="hidden" id="district" value="">`;
        }
      }
    } else {
      districtGroup.style.display = "none";
      districtContainer.innerHTML = `<input type="text" id="district" placeholder="Введите ваш район">`;
    }
  }
}

const form = document.getElementById("propertyForm");
const typeSelect = document.getElementById("type");
const rentPeriodSelect = document.getElementById("rentPeriod");

if (typeSelect && rentPeriodSelect) {
  typeSelect.addEventListener("change", () => {
    if (typeSelect.value === "Аренда") {
      rentPeriodSelect.style.display = "block";
    } else {
      rentPeriodSelect.style.display = "none";
    }
  });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value.trim();
  const type = document.getElementById("type").value;
  const price = document.getElementById("price").value;
  const rentPeriod = document.getElementById("rentPeriod")
    ? document.getElementById("rentPeriod").value
    : null;
  const regionElement = document.getElementById("region");
  const region = regionElement ? regionElement.value.trim() : "";
  const cityElement = document.getElementById("city");
  const city = cityElement ? cityElement.value.trim() : "";
  const districtElement = document.getElementById("district");
  const district = districtElement ? districtElement.value.trim() : "";
  const rooms = document.getElementById("rooms").value;
  const floor = document.getElementById("floor").value;
  const totalFloors = document.getElementById("totalFloors").value;
  const area = document.getElementById("area").value;
  const contacts = document.getElementById("contacts").value.trim();
  const description = document.getElementById("description").value.trim();
  const imageFiles = document.getElementById("images").files;

  if (!title || !price || !region || !city || !rooms || !contacts || !area) {
    alert("Заполните все требуемые поля (включая площадь)");
    return;
  }
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
  const digitCount = contacts.replace(/\D/g, "").length;

  if (!phoneRegex.test(contacts) || digitCount < 10 || digitCount > 12) {
    alert("Пожалуйста, введите корректный номер телефона");
    return;
  }
  const images = [];
  for (let file of imageFiles) {
    const base64 = await fileToBase64(file);
    images.push(base64);
  }

  const newProperty = {
    id: generateId(),
    title,
    type,
    price: Number(price),
    region,
    city,
    district,
    rooms: Number(rooms),
    floor: floor ? Number(floor) : null,
    totalFloors: totalFloors ? Number(totalFloors) : null,
    area: Number(area),
    contacts,
    description,
    images,
    coords: selectedCoords,
    rentPeriod: type === "Аренда" ? rentPeriod : null,
    isClosed: false,
    createdAt: new Date().toISOString(),
  };

  addProperty(newProperty);
  window.location.href = "catalog.html";
});
