
const disciplines = [
  {
    name: "Běh na 60 m",
    spreadsheetId: "1Fy6IJQg7VmU2mpLRCd9mEC9Yq9yQpSUSj80Ro2-Kef0",
    type: "run",
    categories: [
      ["Přípravka", "Přípravka"],
      ["Modrá přípravka", "M.přípravka"],
      ["Mladší mladší dívky", "Ml.m dívky"],
      ["Mladší starší dívky", "Ml.s dívky"],
      ["Mladší mladší chlapci", "Ml.m chlapci"],
      ["Mladší starší chlapci", "Ml.s chlapci"],
      ["Starší mladší dívky", "St.m dívky"],
      ["Starší starší dívky", "St.s dívky"],
      ["Starší mladší chlapci", "St.m chlapci"],
      ["Starší starší chlapci", "St.s chlapci"]
    ]
  },
  {
    name: "Běh na 100 m",
    spreadsheetId: "1U7mi30op6xKt8YPVeCNUfrRX3stL3cQuPpfrAVOjd6w",
    type: "run",
    categories: [
      ["Mladší dorostenky", "Ml. dorky"],
      ["Mladší dorostenci", "Ml. dorci"],
      ["Střední dorostenky", "Stř. dorky"],
      ["Střední dorostenci", "Stř. dorci"],
      ["Starší dorostenky", "St. dorky"],
      ["Starší dorostenci", "St. dorci"],
      ["Ženy", "Ženy"],
      ["Muži", "Muži"]
    ]
  },
  {
    name: "Štafeta 4×60 m",
    spreadsheetId: "17Aq3d3P1J8WLd5okukjrOjjLe8AazOvYNGLH8EHeRs4",
    type: "relay",
    categories: [
      ["Mladší", "Mladší"],
      ["Starší", "Starší"]
    ]
  },
  {
    name: "Štafeta 4×100 m",
    spreadsheetId: "17KXWxpkSAMmmlkonYCD_Pbi5JCaTjyzwii5ycG8Z_VQ",
    type: "relay",
    categories: [
      ["Dorostenky", "Dorostenky"],
      ["Dorostenci", "Dorostenci"],
      ["Ženy", "Ženy"],
      ["Muži", "Muži"]
    ]
  },
  {
    name: "Požární útok",
    spreadsheetId: "1VkFUjJFAo3lb678dii5EkTbKokOoaWL_7ALtxgj2fv8",
    type: "attack",
    categories: [
      ["Mladší", "Mladší"],
      ["Starší", "Starší"],
      ["Dorostenky", "Dorostenky"],
      ["Dorostenci", "Dorostenci"],
      ["Ženy", "Ženy"],
      ["Muži", "Muži"]
    ]
  }
];

const app = document.getElementById("app");

function showHome() {
  app.innerHTML = `
    <h2>Vyber disciplínu</h2>
    <div class="grid">
      ${disciplines.map((discipline, index) => `
        <button class="${["green", "blue", "purple", "orange", "lightblue"][index]}"
          onclick="showCategories(${index})">
          ${discipline.name}
        </button>
      `).join("")}
    </div>
    <p class="note">Výsledky se načítají přímo z výsledkových tabulek.</p>
  `;
}

function showCategories(disciplineIndex) {
  const discipline = disciplines[disciplineIndex];

  app.innerHTML = `
    <button class="back" onclick="showHome()">← Zpět na disciplíny</button>
    <h2>${discipline.name}</h2>
    <div class="grid">
      ${discipline.categories.map((category, index) => `
        <button class="${index % 2 === 0 ? "prep-green" : "green"}"
          onclick="showResults(${disciplineIndex}, ${index})">
          ${escapeHtml(category[0])}
        </button>
      `).join("")}
    </div>
  `;
}

async function loadSheet(spreadsheetId, sheetName) {
  const url = new URL(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq`
  );

  url.searchParams.set("tqx", "out:json");
  url.searchParams.set("sheet", sheetName);

  const response = await fetch(url.toString());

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
    throw new Error("Chyba při načítání listu: " + sheetName);
  }

  return (data.table.rows || []).map(row =>
    (row.c || []).map(cell => cell ? cell.v : "")
  );
}

function parseTime(value) {
  if (value === null || value === undefined) return Infinity;

  let text = String(value).trim();

  if (!text || text === "-" || text === "—") return Infinity;

  text = text.replace(",", ".");
  const number = Number(text);

  return Number.isFinite(number) && number > 0
    ? number
    : Infinity;
}

function formatTime(value) {
  if (value === null || value === undefined || value === "") return "";

  if (typeof value === "number") {
    return value.toFixed(2).replace(".", ",");
  }

  return String(value);
}

function extractResults(rows, type) {
  const results = [];

  rows.forEach(row => {
    const startNumber = row[0];
    const start = Number(String(startNumber).replace(",", "."));

    if (!Number.isFinite(start) || start <= 0) return;

    let item;

    if (type === "run") {
      const surname = row[1] || "";
      const firstName = row[2] || "";
      const team = row[3] || "";
      const time = row[6];
      const parsedTime = parseTime(time);

      if (!surname && !firstName && !team) return;
      if (!Number.isFinite(parsedTime)) return;

      item = {
        start: startNumber,
        name: `${surname} ${firstName}`.trim(),
        team,
        time,
        parsedTime,
        rank: row[7] || ""
      };
    } else if (type === "relay") {
      const team = row[1] || "";
      const time = row[4];
      const parsedTime = parseTime(time);

      if (!team) return;
      if (!Number.isFinite(parsedTime)) return;

      item = {
        start: startNumber,
        team,
        time,
        parsedTime,
        rank: row[5] || ""
      };
    } else {
      const team = row[1] || "";
      const left = row[2] || "";
      const right = row[3] || "";
      const time = row[4];
      const parsedTime = parseTime(time);

      if (!team) return;
      if (!Number.isFinite(parsedTime)) return;

      item = {
        start: startNumber,
        team,
        left,
        right,
        time,
        parsedTime,
        rank: row[5] || ""
      };
    }

    results.push(item);
  });

  results.sort((a, b) => a.parsedTime - b.parsedTime);

  return results;
}

function renderResults(results, type) {
  if (!results.length) {
    return `
      <p class="note">
        Zatím nejsou k dispozici žádné platné výsledky.
      </p>
    `;
  }

  if (type === "run") {
    return `
      <table class="runner-table">
        <thead>
          <tr>
            <th>Poř.</th>
            <th>Jméno</th>
            <th>SDH</th>
            <th>Čas</th>
          </tr>
        </thead>
        <tbody>
          ${results.map((item, index) => `
            <tr>
              <td>${index + 1}.</td>
              <td>${escapeHtml(item.name)}</td>
              <td>${escapeHtml(item.team)}</td>
              <td>${escapeHtml(formatTime(item.time))}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  if (type === "relay") {
    return `
      <table>
        <thead>
          <tr>
            <th>Poř.</th>
            <th>SDH</th>
            <th>Čas</th>
          </tr>
        </thead>
        <tbody>
          ${results.map((item, index) => `
            <tr>
              <td>${index + 1}.</td>
              <td>${escapeHtml(item.team)}</td>
              <td>${escapeHtml(formatTime(item.time))}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  return `
    <table>
      <thead>
        <tr>
          <th>Poř.</th>
          <th>SDH</th>
          <th>Levý proud</th>
          <th>Pravý proud</th>
          <th>Čas</th>
        </tr>
      </thead>
      <tbody>
        ${results.map((item, index) => `
          <tr>
            <td>${index + 1}.</td>
            <td>${escapeHtml(item.team)}</td>
            <td>${escapeHtml(item.left)}</td>
            <td>${escapeHtml(item.right)}</td>
            <td>${escapeHtml(formatTime(item.time))}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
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

async function showResults(disciplineIndex, categoryIndex) {
  const discipline = disciplines[disciplineIndex];
  const category = discipline.categories[categoryIndex];

  const displayName = category[0];
  const sheetName = category[1];

  app.innerHTML = `
    <button class="back" onclick="showCategories(${disciplineIndex})">
      ← Zpět na kategorie
    </button>
    <h2>${escapeHtml(discipline.name)}</h2>
    <h3>${escapeHtml(displayName)}</h3>
    <p class="note">Načítám výsledky…</p>
  `;

  try {
    const rows = await loadSheet(
      discipline.spreadsheetId,
      sheetName
    );

    const results = extractResults(rows, discipline.type);

    app.innerHTML = `
      <button class="back" onclick="showCategories(${disciplineIndex})">
        ← Zpět na kategorie
      </button>
      <h2>${escapeHtml(discipline.name)}</h2>
      <h3>${escapeHtml(displayName)}</h3>
      ${renderResults(results, discipline.type)}
    `;
  } catch (error) {
    app.innerHTML = `
      <button class="back" onclick="showCategories(${disciplineIndex})">
        ← Zpět na kategorie
      </button>
      <h2>${escapeHtml(discipline.name)}</h2>
      <h3>${escapeHtml(displayName)}</h3>
      <p class="note">
        Výsledky se nepodařilo načíst.
        Zkontroluj sdílení tabulky a název listu.
      </p>
      <p class="note">${escapeHtml(error.message)}</p>
    `;
  }
}

showHome();
