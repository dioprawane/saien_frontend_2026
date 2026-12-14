import { NextResponse } from "next/server";
import { Country } from "country-state-city";

export const dynamic = "force-static";

const PRIORITY_CODES = ["SN", "FR"];

export function GET() {
  const displayNames = new Intl.DisplayNames(["fr"], { type: "region" });
  const collator = new Intl.Collator("fr", { sensitivity: "base" });

  const countries = Country.getAllCountries()
    .map((country) => ({
      code: country.isoCode,
      name: displayNames.of(country.isoCode) ?? country.name,
      flag: country.flag,
    }))
    .sort((left, right) => {
      const leftPriority = PRIORITY_CODES.indexOf(left.code);
      const rightPriority = PRIORITY_CODES.indexOf(right.code);
      if (leftPriority !== -1 || rightPriority !== -1) {
        return (leftPriority === -1 ? Infinity : leftPriority) - (rightPriority === -1 ? Infinity : rightPriority);
      }
      return collator.compare(left.name, right.name);
    });

  return NextResponse.json(countries, {
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
