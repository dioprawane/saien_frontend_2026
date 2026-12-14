import { NextResponse, type NextRequest } from "next/server";
import { City } from "country-state-city";

export function GET(request: NextRequest) {
  const countryCode = request.nextUrl.searchParams.get("country")?.trim().toUpperCase() ?? "";

  if (!/^[A-Z]{2}$/.test(countryCode)) {
    return NextResponse.json({ message: "Code pays invalide." }, { status: 400 });
  }

  const collator = new Intl.Collator("fr", { sensitivity: "base" });
  // Certaines entrées sont des divisions administratives (« Dakar Department », « Département de Salémata »).
  const toCityName = (name: string) =>
    name.replace(/\s+Department$/i, "").replace(/^Département (de |d['’])/i, "").trim();
  const names = new Set((City.getCitiesOfCountry(countryCode) ?? []).map((city) => toCityName(city.name)));
  const cities = [...names].filter(Boolean).sort(collator.compare);

  return NextResponse.json(cities, {
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
