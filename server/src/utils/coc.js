// Certificate of Completion (COC) generator: fills a LaTeX template with the
// intern's details and compiles it to a PDF.
//
// Template: server/templates/coc/coc.tex (plus any images/fonts it uses, in the
// same folder). Placeholders look like <<INTERN_NAME>>; see VARIABLES below.
// Values are LaTeX-escaped before they are inserted.
//
// Compiling: uses a local `pdflatex` when the server has one (e.g. a Docker
// image with TeX Live). Otherwise it falls back to the free texlive.net
// compile service, which only accepts text files - so a template with image
// files needs local pdflatex. Force one with LATEX_ENGINE=local|remote.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { formatLong, today } = require("./dates");

const TEMPLATE_DIR = path.join(__dirname, "..", "..", "templates", "coc");
const MAIN_FILE = "coc.tex";
const REMOTE_URL = "https://texlive.net/cgi-bin/latexcgi";

const DEPT_NAMES = {
  appdev: "App Development", webdev: "Web Development", devops: "DevOps", growth: "Growth",
  research: "Research", hr: "Human Resources", leadership: "Leadership",
};

function latexEscape(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_{}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

function variablesFor(user) {
  return {
    INTERN_NAME: user.name,
    ROLE: user.title || "Intern",
    DEPARTMENT: DEPT_NAMES[user.deptKey] || user.deptKey || "",
    EMPLOYEE_ID: user.employeeId || "",
    START_DATE: formatLong(user.joinedDate),
    END_DATE: formatLong(user.internshipEndDate),
    ISSUE_DATE: formatLong(today()),
  };
}

function fillTemplate(tex, vars) {
  return tex.replace(/<<([A-Z_]+)>>/g, (match, key) => (key in vars ? latexEscape(vars[key]) : match));
}

function hasLocalPdflatex() {
  return new Promise((resolve) => {
    execFile("pdflatex", ["--version"], { timeout: 5000 }, (err) => resolve(!err));
  });
}

async function compileLocal(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coc-"));
  try {
    for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), content);
    await new Promise((resolve, reject) => {
      execFile(
        "pdflatex",
        ["-interaction=nonstopmode", "-halt-on-error", "-no-shell-escape", MAIN_FILE],
        { cwd: dir, timeout: 60000 },
        (err, stdout) => (err ? reject(new Error(`pdflatex failed: ${stdout.split("\n").filter((l) => l.startsWith("!")).join(" ") || err.message}`)) : resolve())
      );
    });
    return fs.readFileSync(path.join(dir, MAIN_FILE.replace(/\.tex$/, ".pdf")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function compileRemote(files) {
  const form = new FormData();
  // texlive.net compiles the first file as the main document, named document.tex
  const names = [MAIN_FILE, ...Object.keys(files).filter((n) => n !== MAIN_FILE)];
  for (const name of names) {
    if (!/\.(tex|sty|cls|bib|txt)$/i.test(name)) {
      throw new Error(`The COC template uses ${name}; binary files need pdflatex installed on the server (LATEX_ENGINE=local)`);
    }
    form.append("filecontents[]", files[name].toString("utf8"));
    form.append("filename[]", name === MAIN_FILE ? "document.tex" : name);
  }
  form.append("engine", "pdflatex");
  form.append("return", "pdf");
  const res = await fetch(REMOTE_URL, { method: "POST", body: form, signal: AbortSignal.timeout(60000) });
  const buf = Buffer.from(await res.arrayBuffer());
  if (!res.ok || buf.subarray(0, 4).toString() !== "%PDF") {
    throw new Error("The LaTeX compile service couldn't build the certificate (check the template)");
  }
  return buf;
}

// Returns a Buffer with the filled, compiled COC PDF.
async function generateCoc(user) {
  const mainPath = path.join(TEMPLATE_DIR, MAIN_FILE);
  if (!fs.existsSync(mainPath)) throw new Error("COC template missing: add server/templates/coc/coc.tex");

  const files = {};
  for (const name of fs.readdirSync(TEMPLATE_DIR)) {
    const full = path.join(TEMPLATE_DIR, name);
    if (fs.statSync(full).isFile()) files[name] = fs.readFileSync(full);
  }
  files[MAIN_FILE] = Buffer.from(fillTemplate(files[MAIN_FILE].toString("utf8"), variablesFor(user)), "utf8");

  const engine = process.env.LATEX_ENGINE || ((await hasLocalPdflatex()) ? "local" : "remote");
  return engine === "local" ? compileLocal(files) : compileRemote(files);
}

// "Riya Sharma" + "COC" -> "Riya_Sharma_COC.pdf"
function certificateFileName(name, type) {
  const clean = String(name || "Intern").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_");
  return `${clean || "Intern"}_${type}.pdf`;
}

module.exports = { generateCoc, certificateFileName, fillTemplate, latexEscape, variablesFor };
