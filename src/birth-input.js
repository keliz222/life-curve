// The birth date and time are typed as plain text, so a wrong digit can be taken back one at a time (the browser's own
// date and time fields clear a whole year or month at once). These format what is typed and read it back, and find a
// birth place by name for the place search.

const BirthInput = (() => {
  // Formats what is typed into a field made of number parts, such as year/month/day. Each part has a size and the
  // largest digit it can start with; a bigger first digit can only be a one-digit number, so it gets its 0 at once
  // ("9" for September becomes "09"). Typing a separator after one digit pads it too ("1/" becomes "01/"). The
  // separator is added as soon as a part is full, so it never has to be typed.
  function typeParts(text, parts, separator) {
    const values = parts.map(() => "");
    const last = parts.length - 1;
    let index = 0;
    const full = (i) => values[i].length === parts[i].size;
    for (const char of text) {
      if (/\d/.test(char)) {
        if (full(index)) {
          if (index === last) break;
          index += 1;
        }
        values[index] += char;
        if (values[index].length === 1 && parts[index].size === 2 && Number(char) > parts[index].firstDigitMax) {
          values[index] = "0" + char;
        }
      } else if (values[index].length === 1 && parts[index].size === 2) {
        values[index] = "0" + values[index];
      }
    }
    return values
      .slice(0, index + 1)
      .map((value, i) => (full(i) && i < last ? value + separator : value))
      .join("");
  }

  // The date as year/month/day: "2007" becomes "2007/", "20079" becomes "2007/09/".
  function typeDate(text, deleting) {
    if (deleting) return text;
    return typeParts(text, [{ size: 4 }, { size: 2, firstDigitMax: 1 }, { size: 2, firstDigitMax: 3 }], "/");
  }

  // The time on a 24-hour clock: "14" becomes "14:", and "9" becomes "09:".
  function typeTime(text, deleting) {
    if (deleting) return text;
    return typeParts(text, [{ size: 2, firstDigitMax: 2 }, { size: 2, firstDigitMax: 5 }], ":");
  }

  // "2007/07/28" (or with dashes, dots or one-digit months and days) as "2007-07-28", or null if it isn't a real date.
  function dateFromText(text) {
    const match = text.trim().match(/^(\d{4})\D(\d{1,2})\D(\d{1,2})$/);
    if (!match) return null;
    const [year, month, day] = match.slice(1).map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return `${match[1]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // "2007-07-28" as it is shown in the field: "2007/07/28".
  function textFromDate(date) {
    return date ? date.replaceAll("-", "/") : "";
  }

  // "9:05" or "14:30" as "09:05" or "14:30" (24-hour clock), or null if it isn't a time of day.
  function timeFromText(text) {
    const match = text.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const [hour, minute] = match.slice(1).map(Number);
    if (hour > 23 || minute > 59) return null;
    return `${String(hour).padStart(2, "0")}:${match[2]}`;
  }

  // Birth places (from places.js) whose city, region or country matches what is typed, best first: a city that starts
  // with it, then a word of the place that does, then any place that contains it. Case, spaces and accents are ignored.
  // otherNames gives each English name another name to match too, such as 北京 for Beijing (place-names-zh.js).
  function findPlaces(query, countries, otherNames = {}, limit = 8) {
    const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    const wanted = plain(query);
    if (!wanted) return [];
    const found = [];
    for (const country of countries) {
      for (const region of country.regions) {
        for (const city of Object.keys(region.cities)) {
          const english = [city, region.name, country.name];
          const names = [...english, ...english.map((name) => otherNames[name] ?? "")].map(plain);
          const words = names.join(" ").split(" ");
          let rank = null;
          const cityNames = [names[0], names[english.length]];
          if (cityNames.some((name) => name.startsWith(wanted))) rank = 0;
          else if (words.some((word) => word.startsWith(wanted)) || names.some((name) => name.startsWith(wanted))) rank = 1;
          else if (names.some((name) => name.includes(wanted))) rank = 2;
          if (rank !== null) found.push({ rank, place: { country: country.name, region: region.name, city } });
        }
      }
    }
    return found
      .sort((a, b) => a.rank - b.rank || a.place.city.localeCompare(b.place.city))
      .slice(0, limit)
      .map((match) => match.place);
  }

  return { typeDate, typeTime, dateFromText, textFromDate, timeFromText, findPlaces };
})();
