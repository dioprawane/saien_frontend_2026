export type GeoCountry = {
  code: string;
  name: string;
  flag: string;
};

export async function fetchCountries(): Promise<GeoCountry[]> {
  const response = await fetch("/api/geo/countries");
  if (!response.ok) throw new Error("Impossible de charger la liste des pays.");
  return response.json();
}

export async function fetchCities(countryCode: string): Promise<string[]> {
  const response = await fetch(`/api/geo/cities?country=${encodeURIComponent(countryCode)}`);
  if (!response.ok) throw new Error("Impossible de charger la liste des villes.");
  return response.json();
}

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function matchesSearch(label: string, query: string) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return true;
  return normalize(label).includes(normalizedQuery);
}

/** Retrouve un pays à partir d'un nom saisi librement (ex. « Senegal », « Sénégal »). */
export function findCountryByName(countries: GeoCountry[], name: string) {
  const target = normalize(name);
  if (!target) return undefined;
  return countries.find((country) => normalize(country.name) === target);
}
