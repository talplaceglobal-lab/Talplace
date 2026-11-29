export function parsePropertySearch(query = "") {
  const result = {
    listingType: null,
    propertyType: null,
    bedrooms: null,
    minPrice: null,
    maxPrice: null,
    location: null,
    remainingQuery: "",
  };

  let text = String(query).toLowerCase().trim();

  // LISTING TYPE
  const listingPatterns = [
    { pattern: /\b(for rent|to rent|rent|rental|renting)\b/g, value: "RENT" },
    { pattern: /\b(for sale|to buy|buy|purchase|sale|selling)\b/g, value: "SALE" },
    { pattern: /\b(short let|shortlet|short stay|holiday let)\b/g, value: "SHORT_LET" },
  ];

  for (const item of listingPatterns) {
    if (item.pattern.test(text)) {
      result.listingType = item.value;
      text = text.replace(item.pattern, " ");
      break;
    }
  }

  // PROPERTY TYPE
  const propertyPatterns = [
    { pattern: /\b(apartment|apartments|flat|flats)\b/g, value: "APARTMENT" },
    { pattern: /\b(duplex|duplexes)\b/g, value: "DUPLEX" },
    { pattern: /\b(house|houses|home|homes|bungalow)\b/g, value: "HOUSE" },
    { pattern: /\b(land|plot|plots)\b/g, value: "LAND" },
    { pattern: /\b(commercial property|commercial properties|commercial)\b/g, value: "COMMERCIAL" },
    { pattern: /\b(office|offices)\b/g, value: "OFFICE" },
  ];

  for (const item of propertyPatterns) {
    if (item.pattern.test(text)) {
      result.propertyType = item.value;
      text = text.replace(item.pattern, " ");
      break;
    }
  }

  // BEDROOMS
  const bedroomMatch = text.match(/\b(\d+)\s*(?:bed|beds|bedroom|bedrooms|br)\b/);

  if (bedroomMatch) {
    result.bedrooms = Number(bedroomMatch[1]);
    text = text.replace(bedroomMatch[0], " ");
  }

  // PRICE
  const multipliers = {
    billion: 1_000_000_000,
    bn: 1_000_000_000,
    b: 1_000_000_000,
    million: 1_000_000,
    m: 1_000_000,
    thousand: 1_000,
    k: 1_000,
  };

  const pricePattern =
    /\b(under|below|less than|maximum|max|up to|above|over|more than|minimum|min|at least)\s*(?:ngn|n)?\s*([\d,.]+)\s*(billion|bn|b|million|m|thousand|k)?\b/i;

  const priceMatch = text.match(pricePattern);

  if (priceMatch) {
    const operator = priceMatch[1].toLowerCase();
    const amount = Number(priceMatch[2].replace(/,/g, ""));
    const unit = (priceMatch[3] || "").toLowerCase();
    const price = amount * (multipliers[unit] || 1);

    if (Number.isFinite(price) && price >= 0) {
      if (/^(under|below|less than|maximum|max|up to)$/.test(operator)) {
        result.maxPrice = price;
      } else {
        result.minPrice = price;
      }

      text = text.replace(priceMatch[0], " ");
    }
  } else {
    // A bare amount is treated as the user's maximum budget.
    // Small numbers are retained because they may be street numbers.
    const standalonePattern =
      /(?:\b(?:ngn|n)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(billion|bn|b|million|m|thousand|k)?\b/i;

    const standaloneMatch = text.match(standalonePattern);

    if (standaloneMatch) {
      const amount = Number(standaloneMatch[1].replace(/,/g, ""));
      const unit = (standaloneMatch[2] || "").toLowerCase();
      const price = amount * (multipliers[unit] || 1);

      if (
        Number.isFinite(price) &&
        price > 0 &&
        (unit !== "" || price >= 10000)
      ) {
        result.maxPrice = price;
        text = text.replace(standaloneMatch[0], " ");
      }
    }
  }

  // Remove currency symbols and common connecting words.
  text = text
    .replace(/\u20a6/g, " ")
    .replace(/\b(in|at|around|near|within|located|location|property|properties)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  result.location = text || null;
  result.remainingQuery = text || null;

  return result;
}
