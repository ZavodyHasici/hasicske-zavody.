
const disciplines = [
  {
    id: "60",
    name: "Běh na 60 m",
    color: "green",
    spreadsheetId: "1Fy6IJQg7VmU2mpLRCd9mEC9Yq9yQpSUSj80Ro2-Kef0",
    cats: [
      ["Přípravka", "Přípravka"],
      ["Modrá přípravka", "M. přípravka"],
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
    id: "100",
    name: "Běh na 100 m",
    color: "green",
    spreadsheetId: "1U7mi30op6xKt8YPVeCNUfrRX3stL3cQuPpfrAVOjd6w",
    cats: [
      ["Mladší dorostenky", "Ml.dorky"],
      ["Mladší dorostenci", "Ml.dorci"],
      ["Střední dorostenky", "Stř.dorky"],
      ["Střední dorostenci", "Stř.dorci"],
      ["Starší dorostenky", "St.dorky"],
      ["Starší dorostenci", "St.dorci"],
      ["Ženy", "Ženy"],
      ["Muži", "Muži"]
    ]
  },
  {
    id: "4x60",
    name: "Štafeta 4×60 m",
    color: "blue",
    spreadsheetId: "17Aq3d3P1J8WLd5okukjrOjjLe8AazOvYNGLH8EHeRs4",
    cats: [
      ["Mladší", "Mladší"],
      ["Starší", "Starší"]
    ]
  },
  {
    id: "4x100",
    name: "Štafeta 4×100 m",
    color: "blue",
    spreadsheetId: "17KXWxpkSAMmmlkonYCD_Pbi5JCaTjyzwii5ycG8Z_VQ",
    cats: [
      ["Dorostenky", "Dorostenky"],
      ["Dorostenci", "Dorostenci"],
      ["Ženy", "Ženy"],
      ["Muži", "Muži"]
    ]
  },
  {
    id: "utok",
    name: "Požární útok",
    color: "purple",
    spreadsheetId: "1VkFUjJFAo3lb678dii5EkTbKokOoaWL_7ALtxgj2fv8",
    cats: [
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
let refreshTimer = null;
let currentViewToken = 0;
let loading = false;

function makeButton(label, cls, fn) {
  const button = document.createElement("button");
  button.textContent = label;
  button.className = cls;
  button.type = "button";
  button.addEventListener("click", fn);
  return button;
}

function categoryColor(discipline, category) {
  if (discipline.id === "60") {
    if (category.includes("dívky")) return "orange";
    if (category.includes("chlapci")) return "lightblue";
    return "prep-green";
  }

  if (discipline.id === "100" || discipline.id === "4x100") {
    if (
      category === "Dorostenky" ||
      category === "Ženy" ||
      category.endsWith("dorostenky")
    ) return "orange";

    return "lightblue";
  }

  if (discipline.id === "4x60") {
    return category === "Mladší" ? "orange" : "lightblue";
  }

  if (discipline.id === "utok") {
    return ["Mladší", "Dorostenky", "Ženy"].includes(category)
      ? "orange"
      : "lightblue";
  }

  return discipline.color;
}

function stopAutoRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

function showHome() {
  stopAutoRefresh();
  currentViewToken++;
  app.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = "Vyberte disciplínu";

  const grid = document.createElement("div");
  grid.className = "grid";

  disciplines.forEach((discipline, index) => {
    grid.append(
      makeButton(
        discipline.name,
        discipline.color + (index === 4 ? " full" : ""),
        () => showCategories(discipline)
      )
    );
  });

  app.append(heading, grid);
}

function showCategories(discipline) {
  stopAutoRefresh();
  currentViewToken++;

  app.replaceChildren(
    makeButton("← Zpět na disciplíny", "back", showHome)
  );

  const heading = document.createElement("h2");
  heading.textContent = discipline.name;

  const grid = document.createElement("div");
  grid.className = "grid";

  discipline.cats.forEach(([displayName, sheetName]) => {
    grid.append(
      makeButton(
        displayName,
        categoryColor(discipline, displayName),
        () => showResults(discipline, displayName, sheetName)
      )
    );
  });

  app.append(heading, grid);
}

function cellText(cell) {
  if (!cell) return "";

  const value =
    cell.f !== undefined && cell.f !== null
      ? cell.f
      : cell.v;

  return value === undefined || value === null
    ? ""
    : String(value).trim();
}

function parseTime(value) {
  if (value === null || value === undefined) return Infinity;

  const text = String(value)
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");

  if (!text || text === "-" || text === "—") {
    return Infinity;
  }

  const number = Number(text);

  return Number.isFinite(number) && number > 0
    ? number
    : Infinity;
}

function formatTime(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value).trim();
}

function getCell(row, index) {
  return cellText(row.c && row.c[index]);
}

function extractResults(discipline, rows) {
  const isRunner =
    discipline.id === "60" || discipline.id === "100";

  const timeColumn = isRunner ? 6 : 4;

  const dataRows = rows.filter(row => {
    const startNumber = getCell(row, 0);
    const normalizedNumber = startNumber.replace(",", ".");

    const hasStartNumber =
      normalizedNumber !== "" &&
      Number.isFinite(Number(normalizedNumber)) &&
      Number(normalizedNumber) > 0;

    const surname = isRunner ? getCell(row, 1) : "";
    const firstName = isRunner ? getCell(row, 2) : "";
    const team = isRunner ? getCell(row, 3) : getCell(row, 1);

    const left =
      discipline.id === "utok" ? getCell(row, 2) : "";

    const right =
      discipline.id === "utok" ? getCell(row, 3) : "";

    const hasCompetitor = isRunner
      ? Boolean(surname || firstName || team)
      : Boolean(team || left || right);

    return hasStartNumber && hasCompetitor;
  });

  return dataRows.map(row => {
    const startNumber = getCell(row, 0);
    const surname = isRunner ? getCell(row, 1) : "";
    const firstName = isRunner ? getCell(row, 2) : "";

    const team = isRunner
      ? getCell(row, 3)
      : getCell(row, 1);

    const left =
      discipline.id === "utok" ? getCell(row, 2) : "";

    const right =
      discipline.id === "utok" ? getCell(row, 3) : "";

    const time = getCell(row, timeColumn);

    return {
      startNumber,
      name: [surname, firstName].filter(Boolean).join(" "),
      team,
      left,
      right,
      time: formatTime(time),
      numericTime: parseTime(time)
    };
  });
}

async function fetchSheet(discipline, sheetName) {
  const url = new URL(
    `https://docs.google.com/spreadsheets/d/${discipline.spreadsheetId}/gviz/tq`
  );

  url.searchParams.set("tqx", "out:json");
  url.searchParams.set("sheet", sheetName);

  const response = await fetch(url.toString(), {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(
      `Google Tabulka vrátila chybu HTTP ${response.status}.`
    );
  }

  const raw = await response.text();

  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");

  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error(
      "Google Tabulka nevrátila očekávaná data. Zkontroluj veřejné sdílení."
    );
  }

  const payload = JSON.parse(
    raw.slice(firstBrace, lastBrace + 1)
  );

  if (payload.status === "error") {
    const message = payload.errors
      ?.map(error => error.detailed_message || error.message)
      .filter(Boolean)
      .join(" ");

    throw new Error(
      message || "Google Tabulka oznámila chybu při načítání."
    );
  }

  if (!payload.table || !Array.isArray(payload.table.rows)) {
    throw new Error(
      "Google Tabulka neobsahuje žádné čitelné řádky."
    );
  }

  return payload.table.rows;
}

function buildResultsTable(discipline, results) {
  const valid = results
    .filter(row => Number.isFinite(row.numericTime))
    .sort((a, b) => a.numericTime - b.numericTime);

  const rankByRow = new Map();

  let lastTime = null;
  let lastRank = null;

  valid.forEach((row, index) => {
    if (lastTime === null || row.numericTime !== lastTime) {
      lastRank = index + 1;
      lastTime = row.numericTime;
    }

    rankByRow.set(row, lastRank);
  });

  const table = document.createElement("table");
  const head = document.createElement("tr");

  const headers = discipline.id === "utok"
    ? [
        "Pořadí",
        "SDH",
        "Levý proud",
        "Pravý proud",
        "Výsledný čas"
      ]
    : (discipline.id === "60" || discipline.id === "100")
      ? [
          "Pořadí",
          "St. číslo",
          "Závodník",
          "SDH",
          "Výsledný čas"
        ]
      : [
          "Pořadí",
          "St. číslo",
          "SDH",
          "Výsledný čas"
        ];

  headers.forEach(label => {
    const th = document.createElement("th");
    th.textContent = label;
    head.append(th);
  });

  table.append(head);

  const sorted = [
    ...valid,
    ...results.filter(row => !Number.isFinite(row.numericTime))
  ];

  sorted.forEach(row => {
    const tr = document.createElement("tr");
    let values;

    if (discipline.id === "utok") {
      values = [
        rankByRow.get(row) ?? "—",
        row.team || "—",
        row.left || "—",
        row.right || "—",
        row.time || "—"
      ];
    } else if (
      discipline.id === "60" ||
      discipline.id === "100"
    ) {
      values = [
        rankByRow.get(row) ?? "—",
        row.startNumber || "—",
        row.name || "—",
        row.team || "—",
        row.time || "—"
      ];
    } else {
      values = [
        rankByRow.get(row) ?? "—",
        row.startNumber || "—",
        row.team || "—",
        row.time || "—"
      ];
    }

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    });

    table.append(tr);
  });

  return table;
}

async function loadResults(
  discipline,
  category,
  sheetName,
  token,
  statusElement,
  contentElement
) {
  // Zamezí souběžnému načítání při pomalejším připojení.
  if (loading) return;
  loading = true;

  try {
    statusElement.textContent =
      "Načítám výsledky z Google Tabulky…";

    const rawRows = await fetchSheet(discipline, sheetName);
    const results = extractResults(discipline, rawRows);

    if (token !== currentViewToken) return;

    contentElement.replaceChildren();

    if (results.length === 0) {
      statusElement.textContent =
        "V této kategorii zatím nejsou přihlášení žádní soutěžící.";
    } else {
      statusElement.textContent =
        `Načteno ${results.length} soutěžících. Automatická aktualizace každých 5 sekund.`;

      contentElement.append(
        buildResultsTable(discipline, results)
      );
    }

    const updated = document.createElement("p");
    updated.className = "note";
    updated.textContent =
      `Poslední načtení: ${new Date().toLocaleTimeString("cs-CZ")}`;

    contentElement.append(updated);

  } catch (error) {
    if (token !== currentViewToken) return;

    statusElement.textContent =
      `Výsledky se nepodařilo načíst: ${error.message} Zkontroluj, zda je tabulka sdílená jako „Kdokoli s odkazem – Čtenář“.`;

  } finally {
    loading = false;
  }
}

function showResults(discipline, category, sheetName) {
  stopAutoRefresh();

  const token = ++currentViewToken;

  app.replaceChildren(
    makeButton(
      "← Kategorie",
      "back",
      () => showCategories(discipline)
    )
  );

  const heading = document.createElement("h2");
  heading.textContent = discipline.name;

  const subheading = document.createElement("h3");
  subheading.textContent = category;

  const status = document.createElement("p");
  status.className = "note";
  status.textContent = "Připravuji načtení výsledků…";

  const content = document.createElement("div");

  const refresh = makeButton(
    "↻ Aktualizovat výsledky",
    "back",
    () => loadResults(
      discipline,
      category,
      sheetName,
      token,
      status,
      content
    )
  );

  app.append(
    heading,
    subheading,
    refresh,
    status,
    content
  );

  loadResults(
    discipline,
    category,
    sheetName,
    token,
    status,
    content
  );

  refreshTimer = setInterval(() => {
    loadResults(
      discipline,
      category,
      sheetName,
      token,
      status,
      content
    );
  }, 5000);
}

showHome();
