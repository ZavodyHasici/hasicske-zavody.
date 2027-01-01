
const disciplines = [
  {
    name: "Běh na 60 m",
    spreadsheetId: "1Fy6IJQg7VmU2mpLRCd9mEC9Yq9yQpSUSj80Ro2-Kef0",
    type: "run",
    categories: [
      { label: "Přípravka", gid: "1910584505" },
      { label: "Modrá přípravka", gid: "0" },
      { label: "Mladší mladší dívky", gid: "1583156707" },
      { label: "Mladší starší dívky", gid: "1790530009" },
      { label: "Mladší mladší chlapci", gid: "103128009" },
      { label: "Mladší starší chlapci", gid: "296811380" },
      { label: "Starší mladší dívky", gid: "763596563" },
      { label: "Starší starší dívky", gid: "924022236" },
      { label: "Starší mladší chlapci", gid: "1843776056" },
      { label: "Starší starší chlapci", gid: "1662597781" }
    ]
  },
  {
    name: "Běh na 100 m",
    spreadsheetId: "1U7mi30op6xKt8YPVeCNUfrRX3stL3cQuPpfrAVOjd6w",
    type: "run",
    categories: [
      { label: "Mladší dorostenky", sheet: "Ml.dorky" },
      { label: "Mladší dorostenci", sheet: "Ml.dorci" },
      { label: "Střední dorostenky", sheet: "Stř.dorky" },
      { label: "Střední dorostenci", sheet: "Stř.dorci" },
      { label: "Starší dorostenky", sheet: "St.dorky" },
      { label: "Starší dorostenci", sheet: "St.dorci" },
      { label: "Ženy", sheet: "Ženy" },
      { label: "Muži", gid: "561580774" }
    ]
  },
  {
    name: "Štafeta 4×60 m",
    spreadsheetId: "17Aq3d3P1J8WLd5okukjrOjjLe8AazOvYNGLH8EHeRs4",
    type: "relay",
    categories: [
      { label: "Mladší", sheet: "Mladší" },
      { label: "Starší", gid: "1033865905" }
    ]
  },
  {
    name: "Štafeta 4×100 m",
    spreadsheetId: "17KXWxpkSAMmmlkonYCD_Pbi5JCaTjyzwii5ycG8Z_VQ",
    type: "relay",
    categories: [
      { label: "Dorostenky", gid: "737691171" },
      { label: "Dorostenci", gid: "741297493" },
      { label: "Ženy", gid: "625388883" },
      { label: "Muži", gid: "1796258045" }
    ]
  },
  {
    name: "Požární útok",
    spreadsheetId: "1VkFUjJFAo3lb678dii5EkTbKokOoaWL_7ALtxgj2fv8",
    type: "attack",
    categories: [
      { label: "Mladší", gid: "882291488" },
      { label: "Starší", gid: "1194002357" },
      { label: "Dorostenky", gid: "733394651" },
      { label: "Dorostenci", gid: "1350147373" },
      { label: "Ženy", gid: "45287823" },
      { label: "Muži", gid: "2121070266" }
    ]
  }
];

const app = document.getElementById("app");

let currentDiscipline = null;
let currentCategory = null;
let refreshVersion = 0;
let loadingResults = false;
let refreshTimer = null;

// AUTOMATICKÁ AKTUALIZACE KAŽDOU 1 SEKUNDU
const REFRESH_INTERVAL = 1000;

function stopAutoRefresh() {
  if (refreshTimer !== null) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let insideQuotes = false;

  text = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    const nextCharacter = text[i + 1];

    if (character === '"') {
      if (insideQuotes && nextCharacter === '"') {
        cell += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (character === "," && !insideQuotes) {
      row.push(cell);
      cell = "";
    } else if (
      (character === "\n" || character === "\r") &&
      !insideQuotes
    ) {
      if (character === "\r" && nextCharacter === "\n") i++;

      row.push(cell);

      if (row.some(value => value.trim() !== "")) {
        rows.push(row);
      }

      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  row.push(cell);

  if (row.some(value => value.trim() !== "")) {
    rows.push(row);
  }

  return rows;
}

async function loadCsvSheet(spreadsheetId, gid) {
  const url = new URL(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export`
  );

  url.searchParams.set("format", "csv");
  url.searchParams.set("gid", gid);
  url.searchParams.set("_", Date.now().toString());

  const response = await fetch(url.toString(), {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("CSV tabulku se nepodařilo načíst.");
  }

  const text = await response.text();

  if (
    text.includes("<html") ||
    text.includes("accounts.google.com")
  ) {
    throw new Error(
      "Google nevrátil CSV data. Zkontroluj sdílení tabulky."
    );
  }

  return parseCsv(text);
}

async function loadGvizSheet(spreadsheetId, category) {
  const url = new URL(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq`
  );

  url.searchParams.set("tqx", "out:json");

  if (category.gid !== undefined) {
    url.searchParams.set("gid", category.gid);
  } else {
    url.searchParams.set("sheet", category.sheet);
  }

  url.searchParams.set("_", Date.now().toString());

  const response = await fetch(url.toString(), {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("Tabulku se nepodařilo načíst.");
  }

  const text = await response.text();

  const match = text.match(
    /google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/
  );

  if (!match) {
    throw new Error("Google Sheets nevrátil platná data.");
  }

  const data = JSON.parse(match[1]);

  if (data.status === "error") {
    throw new Error("Google Sheets vrátil chybu při načítání.");
  }

  return (data.table.rows || []).map(row =>
    (row.c || []).map(cell => cell ? cell.v : "")
  );
}

async function loadSheet(spreadsheetId, category) {
  // Běh na 60 m používá CSV.
  if (
    spreadsheetId ===
    "1Fy6IJQg7VmU2mpLRCd9mEC9Yq9yQpSUSj80Ro2-Kef0"
  ) {
    return loadCsvSheet(spreadsheetId, category.gid);
  }

  // Ostatní disciplíny používají Google Visualization.
  return loadGvizSheet(spreadsheetId, category);
}

function parseTime(value) {
  if (value === null || value === undefined) {
    return Infinity;
  }

  const text = String(value).trim();

  if (
    !text ||
    text === "-" ||
    text === "—" ||
    text.toUpperCase() === "DNF" ||
    text.toUpperCase() === "#REF!"
  ) {
    return Infinity;
  }

  const number = Number(text.replace(",", "."));

  return Number.isFinite(number) && number > 0
    ? number
    : Infinity;
}

function formatTime(value) {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === "" ||
    String(value).trim() === "0" ||
    String(value).trim() === "0,00" ||
    String(value).trim() === "0.00"
  ) {
    return "—";
  }

  if (typeof value === "number") {
    return value.toFixed(2).replace(".", ",");
  }

  return String(value);
}

function extractResults(rows, type) {
  const results = [];

  rows.forEach(row => {
    const startNumber = row[0];

    const start = Number(
      String(startNumber ?? "").trim().replace(",", ".")
    );

    if (!Number.isFinite(start) || start <= 0) {
      return;
    }

    let item;

    if (type === "run") {
      const surname = row[1] || "";
      const firstName = row[2] || "";
      const team = row[3] || "";
      const time = row[6];

      // Závodník se zobrazí po vyplnění jména nebo příjmení.
      if (
        !String(surname).trim() &&
        !String(firstName).trim()
      ) {
        return;
      }

      item = {
        startNumber: String(startNumber),
        name: `${surname} ${firstName}`.trim(),
        team,
        attempt1: row[4] || "",
        attempt2: row[5] || "",
        time,
        parsedTime: parseTime(time),
        rank: row[7] || ""
      };

    } else if (type === "relay") {
      const team = row[1] || "";
      const attempt1 = row[2] || "";
      const attempt2 = row[3] || "";
      const time = row[4];
      const rank = row[5] || "";

      // Družstvo se zobrazí po vyplnění SDH.
      if (!String(team).trim()) return;

      item = {
        startNumber: String(startNumber),
        team,
        attempt1,
        attempt2,
        time,
        parsedTime: parseTime(time),
        rank: rank === "#REF!" || rank === "-" ? "" : rank
      };

    } else {
      const team = row[1] || "";
      const left = row[2] || "";
      const right = row[3] || "";
      const time = row[4];
      const rank = row[5] || "";

      // Družstvo se zobrazí po vyplnění SDH.
      if (!String(team).trim()) return;

      item = {
        startNumber: String(startNumber),
        team,
        left,
        right,
        time,
        parsedTime: parseTime(time),
        rank: rank === "#REF!" || rank === "-" ? "" : rank
      };
    }

    results.push(item);
  });

  results.sort((a, b) => {
    const aValid = Number.isFinite(a.parsedTime);
    const bValid = Number.isFinite(b.parsedTime);

    if (aValid !== bValid) return aValid ? -1 : 1;
    if (!aValid) return 0;

    return a.parsedTime - b.parsedTime;
  });

  return results;
}

function getPosition(item, index) {
  if (!Number.isFinite(item.parsedTime)) return "—";

  const rank = String(item.rank ?? "").trim();

  if (
    rank &&
    rank !== "-" &&
    rank !== "#REF!" &&
    rank.toUpperCase() !== "N/A"
  ) {
    return rank;
  }

  return index + 1;
}

function categoryColor(category, index) {
  const label = category.label.toLocaleLowerCase("cs");

  if (label.includes("přípravka")) return "lightblue";
  if (/(dívk|dorostenk|ženy)/.test(label)) return "yellow";
  if (/(chlap|dorosten|muži)/.test(label)) return "green";

  return index % 2 === 0 ? "purple" : "orange";
}

function showHome() {
  stopAutoRefresh();

  currentDiscipline = null;
  currentCategory = null;
  refreshVersion++;

  app.innerHTML = `
    <h2>Výběr disciplíny</h2>

    <div class="grid">
      ${disciplines.map((discipline, index) => `
        <button
          class="${["green", "blue", "purple", "orange", "lightblue"][index]}"
          onclick="showCategories(${index})"
        >
          ${escapeHtml(discipline.name)}
        </button>
      `).join("")}
    </div>
  `;
}

function showCategories(disciplineIndex) {
  stopAutoRefresh();

  currentDiscipline = null;
  currentCategory = null;
  refreshVersion++;

  const discipline = disciplines[disciplineIndex];

  app.innerHTML = `
    <button class="back" onclick="showHome()">
      ← Zpět na disciplíny
    </button>

    <h2>${escapeHtml(discipline.name)}</h2>

    <div class="grid">
      ${discipline.categories.map((category, index) => `
        <button
          class="${categoryColor(category, index)}"
          onclick="showResults(${disciplineIndex}, ${index})"
        >
          ${escapeHtml(category.label)}
        </button>
      `).join("")}
    </div>
  `;
}

function renderResults(results, type) {
  if (!results.length) {
    return `
      <p class="note">
        Zatím nejsou k dispozici žádné výsledky.
      </p>
    `;
  }

  if (type === "run") {
    return `
      <table class="runner-table">
        <thead>
          <tr>
            <th>St. číslo</th>
            <th>Jméno</th>
            <th>SDH</th>
            <th>Pokus 1</th>
            <th>Pokus 2</th>
            <th>Výsledný čas</th>
            <th>Umístění</th>
          </tr>
        </thead>
        <tbody>
          ${results.map((item, index) => `
            <tr>
              <td>${escapeHtml(item.startNumber)}</td>
              <td>${escapeHtml(item.name)}</td>
              <td>${escapeHtml(item.team)}</td>
              <td>${escapeHtml(formatTime(item.attempt1))}</td>
              <td>${escapeHtml(formatTime(item.attempt2))}</td>
              <td class="result-time">${escapeHtml(formatTime(item.time))}</td>
              <td class="rank-cell">
                ${escapeHtml(getPosition(item, index))}
                ${Number.isFinite(item.parsedTime) ? "." : ""}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  if (type === "relay") {
    return `
      <table class="runner-table">
        <thead>
          <tr>
            <th>St. číslo</th>
            <th>SDH</th>
            <th>Pokus 1</th>
            <th>Pokus 2</th>
            <th>Výsledný čas</th>
            <th>Umístění</th>
          </tr>
        </thead>
        <tbody>
          ${results.map((item, index) => `
            <tr>
              <td>${escapeHtml(item.startNumber)}</td>
              <td>${escapeHtml(item.team)}</td>
              <td>${escapeHtml(formatTime(item.attempt1))}</td>
              <td>${escapeHtml(formatTime(item.attempt2))}</td>
              <td class="result-time">${escapeHtml(formatTime(item.time))}</td>
              <td class="rank-cell">
                ${escapeHtml(getPosition(item, index))}
                ${Number.isFinite(item.parsedTime) ? "." : ""}
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  return `
    <table class="runner-table">
      <thead>
        <tr>
          <th>St. číslo</th>
          <th>SDH</th>
          <th>Levý proud</th>
          <th>Pravý proud</th>
          <th>Výsledný čas</th>
          <th>Umístění</th>
        </tr>
      </thead>
      <tbody>
        ${results.map((item, index) => `
          <tr>
            <td>${escapeHtml(item.startNumber)}</td>
            <td>${escapeHtml(item.team)}</td>
            <td>${escapeHtml(formatTime(item.left))}</td>
            <td>${escapeHtml(formatTime(item.right))}</td>
            <td class="result-time">${escapeHtml(formatTime(item.time))}</td>
            <td class="rank-cell">
              ${escapeHtml(getPosition(item, index))}
              ${Number.isFinite(item.parsedTime) ? "." : ""}
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

async function refreshResults() {
  if (
    currentDiscipline === null ||
    currentCategory === null ||
    loadingResults
  ) {
    return;
  }

  loadingResults = true;

  const version = ++refreshVersion;
  const disciplineIndex = currentDiscipline;
  const categoryIndex = currentCategory;

  const discipline = disciplines[disciplineIndex];
  const category = discipline.categories[categoryIndex];

  try {
    const rows = await loadSheet(
      discipline.spreadsheetId,
      category
    );

    if (
      version !== refreshVersion ||
      currentDiscipline !== disciplineIndex ||
      currentCategory !== categoryIndex
    ) {
      return;
    }

    const results = extractResults(rows, discipline.type);

    app.innerHTML = `
      <button
        class="back"
        onclick="showCategories(${disciplineIndex})"
      >
        ← Zpět na kategorie
      </button>

      <h2>${escapeHtml(discipline.name)}</h2>
      <h3>${escapeHtml(category.label)}</h3>

      ${renderResults(results, discipline.type)}
    `;

  } catch (error) {
    console.error("Chyba načítání výsledků:", error);

    if (
      version === refreshVersion &&
      currentDiscipline === disciplineIndex &&
      currentCategory === categoryIndex
    ) {
      app.innerHTML = `
        <button
          class="back"
          onclick="showCategories(${disciplineIndex})"
        >
          ← Zpět na kategorie
        </button>

        <h2>${escapeHtml(discipline.name)}</h2>
        <h3>${escapeHtml(category.label)}</h3>

        <p class="note">
          Výsledky se nepodařilo načíst.
          Další pokus proběhne automaticky.
        </p>
      `;
    }

  } finally {
    loadingResults = false;
  }
}

function showResults(disciplineIndex, categoryIndex) {
  stopAutoRefresh();

  currentDiscipline = disciplineIndex;
  currentCategory = categoryIndex;

  app.innerHTML = `
    <button
      class="back"
      onclick="showCategories(${disciplineIndex})"
    >
      ← Zpět na kategorie
    </button>

    <h2>${escapeHtml(disciplines[disciplineIndex].name)}</h2>

    <h3>
      ${escapeHtml(
        disciplines[disciplineIndex].categories[categoryIndex].label
      )}
    </h3>

    <p class="note">Načítám výsledky…</p>
  `;

  refreshResults();

  // AUTOMATICKÁ AKTUALIZACE KAŽDOU 1 SEKUNDU
  refreshTimer = setInterval(
    refreshResults,
    REFRESH_INTERVAL
  );
}

showHome();
