"use client";

import { useEffect, useMemo, useState } from "react";
import SearchableSelect from "@/components/forms/SearchableSelect";
import { fetchCities, fetchCountries, findCountryByName, type GeoCountry } from "@/lib/geo";

let countriesPromise: Promise<GeoCountry[]> | null = null;
const citiesPromises = new Map<string, Promise<string[]>>();

const loadCountries = () => {
  countriesPromise ??= fetchCountries().catch((error) => {
    countriesPromise = null;
    throw error;
  });
  return countriesPromise;
};

const loadCities = (code: string) => {
  let promise = citiesPromises.get(code);
  if (!promise) {
    promise = fetchCities(code).catch((error) => {
      citiesPromises.delete(code);
      throw error;
    });
    citiesPromises.set(code, promise);
  }
  return promise;
};

type CountryCityFieldsProps = {
  country: string;
  city: string;
  onCountryChange: (country: string) => void;
  onCityChange: (city: string) => void;
  required?: boolean;
  labelClassName?: string;
};

/** Pays (liste avec recherche) et ville correspondante. Les valeurs stockées sont les noms en français. */
export default function CountryCityFields({
  country,
  city,
  onCountryChange,
  onCityChange,
  required = false,
  labelClassName,
}: CountryCityFieldsProps) {
  const [countries, setCountries] = useState<GeoCountry[] | null>(null);
  const [citiesByCode, setCitiesByCode] = useState<Record<string, string[]>>({});
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCountries()
      .then((list) => {
        if (!cancelled) setCountries(list);
      })
      .catch(() => {
        if (!cancelled) setLoadError("La liste des pays n'a pas pu être chargée.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCountry = useMemo(
    () => (countries ? findCountryByName(countries, country) : undefined),
    [countries, country],
  );
  const countryCode = selectedCountry?.code ?? "";

  useEffect(() => {
    if (!countryCode || citiesByCode[countryCode]) return;

    let cancelled = false;
    loadCities(countryCode)
      .then((list) => {
        if (!cancelled) setCitiesByCode((previous) => ({ ...previous, [countryCode]: list }));
      })
      .catch(() => {
        if (!cancelled) setCitiesByCode((previous) => ({ ...previous, [countryCode]: [] }));
      });
    return () => {
      cancelled = true;
    };
  }, [countryCode, citiesByCode]);

  const countryOptions = useMemo(() => {
    const options = (countries ?? []).map((item) => ({ value: item.name, label: item.name, prefix: item.flag }));
    // Conserve une valeur existante qui ne correspond à aucun pays de la liste.
    if (country && countries && !selectedCountry) {
      options.unshift({ value: country, label: country, prefix: "" });
    }
    return options;
  }, [countries, country, selectedCountry]);

  const cities = countryCode ? citiesByCode[countryCode] : undefined;
  const cityOptions = useMemo(() => {
    const options = (cities ?? []).map((name) => ({ value: name, label: name }));
    if (city && cities && !cities.includes(city)) {
      options.unshift({ value: city, label: city });
    }
    return options;
  }, [cities, city]);

  return (
    <>
      <SearchableSelect
        label="Pays"
        required={required}
        labelClassName={labelClassName}
        value={country}
        options={countryOptions}
        loading={!countries && !loadError}
        placeholder="Sélectionner un pays"
        searchPlaceholder="Rechercher un pays..."
        emptyMessage={loadError ?? "Aucun pays trouvé."}
        onChange={(nextCountry) => {
          if (nextCountry !== country) {
            onCountryChange(nextCountry);
            onCityChange("");
          }
        }}
      />

      <SearchableSelect
        label="Ville"
        required={required}
        labelClassName={labelClassName}
        value={city}
        options={cityOptions}
        disabled={!country}
        loading={Boolean(countryCode) && !cities}
        allowCustomValue
        placeholder={country ? "Sélectionner une ville" : "Choisissez d'abord un pays"}
        searchPlaceholder="Rechercher ou saisir une ville..."
        emptyMessage="Aucune ville trouvée : saisissez-la dans la recherche."
        onChange={onCityChange}
      />
    </>
  );
}
