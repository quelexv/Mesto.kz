/* ==========================================================================
   1. ЛОКАЛЬНОЕ ХРАНИЛИЩЕ
   ========================================================================== */
const DB_NAME = "real_estate_db";

export const getProperties = () => {
  const data = localStorage.getItem(DB_NAME);
  return data ? JSON.parse(data) : [];
};

export const saveProperties = (properties) => {
  localStorage.setItem(DB_NAME, JSON.stringify(properties));
};

export const addProperty = (property) => {
  const properties = getProperties();
  properties.push(property);
  saveProperties(properties);
};

export const deleteProperty = (id) => {
  const properties = getProperties().filter((p) => p.id !== id);
  saveProperties(properties);
};

export const updatePropertyStatus = (id, isClosed) => {
  const properties = getProperties().map((p) => {
    if (p.id === id) return { ...p, isClosed };
    return p;
  });
  saveProperties(properties);
};

export const getPropertyById = (id) => {
  return getProperties().find((p) => p.id === id);
};

const FAVORITES_KEY = "real_estate_favorites";

export const getFavorites = () => {
  const data = localStorage.getItem(FAVORITES_KEY);
  return data ? JSON.parse(data) : [];
};

export const isFavorite = (id) => {
  return getFavorites().includes(id);
};

export const toggleFavorite = (id) => {
  const favs = getFavorites();
  const index = favs.indexOf(id);
  if (index === -1) {
    favs.push(id);
  } else {
    favs.splice(index, 1);
  }
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
  return index === -1;
};
