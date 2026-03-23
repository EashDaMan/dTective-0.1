console.log("dTective AI is watching...");

/* 
  GLOBAL STATE
 */
let ignoreUntilChange = false; //implement proper ignore later
let lastText = ""; // tried to implement edit where it snaps cursor to PII

/* 
  WATCHER
 */
document.addEventListener("input", (e) => {
  const target = e.target;

  if (!target || (!target.value && !target.innerText)) return;

  const text = target.value || target.innerText;

  if (text !== lastText) {
    ignoreUntilChange = false;
    lastText = text;
  }

  if (!ignoreUntilChange) {
    checkForPII(text, target);
  }
});

/* 
  FIND PII MATCHES
 */
function findPII(text) {
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  const phoneRegex =
    /\b(\+?1[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
  const ssnRegex = /\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/g;

  let matches = [];
  let m;

  while ((m = emailRegex.exec(text)) !== null) {
    matches.push({ value: m[0], type: "Email", severity: "low" });
  }

  while ((m = phoneRegex.exec(text)) !== null) {
    matches.push({ value: m[0], type: "Phone", severity: "low" });
  }

  while ((m = ssnRegex.exec(text)) !== null) {
    matches.push({ value: m[0], type: "SSN", severity: "high" });
  }

  return matches;
}

/* 
  MAIN CHECK
 */
function checkForPII(text, inputElement) {
  const matches = findPII(text);

  if (matches.length > 0) {
    showInlineWarning(matches, inputElement);
  } else {
    removeWarning();
  }
}

/* 
  UI - AI inspired for the UI aesthetic (ChatGPT)
 */
function showInlineWarning(matches, inputElement) {
  removeWarning();

  const isHigh = matches.some((m) => m.severity === "high");
  const borderColor = isHigh ? "#ef4444" : "#3b82f6";
  const buttonColor = isHigh ? "#ef4444" : "#2563eb";

  // Get unique types
  const types = [...new Set(matches.map(m => m.type))];

  // Build readable sentence
  let summaryText = "";
  if (types.length === 1) {
    summaryText = `${types[0]} detected`;
  } else if (types.length === 2) {
    summaryText = `${types[0]} and ${types[1]} detected`;
  } else {
    summaryText = `Multiple types of sensitive data detected`;
  }

  const warning = document.createElement("div");
  warning.id = "dtective-warning";

  Object.assign(warning.style, {
    width: "100%",
    maxWidth: "650px",
    margin: "10px auto",
    background: "#111827",
    border: `2px solid ${borderColor}`,
    borderRadius: "12px",
    padding: "14px",
    fontFamily: "system-ui, sans-serif",
    color: "white",
    boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
    boxSizing: "border-box"
  });

  warning.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="color:${borderColor}; font-weight:bold;">🛡</span>
        <span style="font-weight:600;">dTective AI Warning</span>
      </div>
      <span id="close-warning" style="cursor:pointer; opacity:0.7;">✕</span>
    </div>

    <div style="margin-top:8px; font-size:14px; color:#d1d5db;">
      <strong>${summaryText}</strong>

      <div style="margin-top:4px; font-size:12px; color:#9ca3af;">
        Click any item to remove it, or redact all
      </div>

      <div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:6px;">
        ${matches.map(m => `
          <span class="pii-chip" data-value="${m.value}" style="
            background: rgba(239,68,68,0.15);
            border: 1px solid ${borderColor};
            padding: 4px 8px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 12px;
            transition: all 0.2s ease;
          ">
            <strong>${m.type}:</strong> ${m.value}
          </span>
        `).join("")}
      </div>
    </div>

    <div style="margin-top:12px; display:flex; gap:10px;">
      <button type="button" id="redact-all-btn" style="
        background:${buttonColor};
        border:none;
        color:white;
        padding:8px 14px;
        border-radius:8px;
        cursor:pointer;
        font-weight:500;">
        Redact All
      </button>

      <button type="button" id="ignore-btn" style="
        background:#374151;
        border:none;
        color:#d1d5db;
        padding:8px 14px;
        border-radius:8px;
        cursor:pointer;
        font-weight:500;">
        Ignore
      </button>
    </div>
  `;

  let container =
    inputElement.closest("form") || inputElement.parentElement;

  if (container) {
    container.prepend(warning);
  } else {
    document.body.prepend(warning);
  }

  // Close
  document.getElementById("close-warning").onclick = removeWarning;

  // Ignore
  document.getElementById("ignore-btn").onclick = () => {
    ignoreUntilChange = true;
    removeWarning();
  };

  // REDACT ALL 
  document.getElementById("redact-all-btn").onclick = () => {
    let updatedText = inputElement.value || inputElement.innerText;

    matches.forEach(m => {
      updatedText = updatedText.replaceAll(m.value, "[REMOVED]");
    });

    if (inputElement.tagName === "TEXTAREA") {
      inputElement.value = updatedText;
    } else {
      inputElement.innerText = updatedText;
    }

    removeWarning();
  };

  // CLICKABLE INDIVIDUAL REMOVAL
  document.querySelectorAll(".pii-chip").forEach((el) => {
    el.onmouseenter = () => {
      el.style.background = "rgba(239,68,68,0.3)";
    };
    el.onmouseleave = () => {
      el.style.background = "rgba(239,68,68,0.15)";
    };

    el.onclick = () => {
      const value = el.getAttribute("data-value");

      if (inputElement.tagName === "TEXTAREA") {
        inputElement.value = inputElement.value.replace(value, "[REMOVED]");
      } else {
        inputElement.innerText = inputElement.innerText.replace(value, "[REMOVED]");
      }

      removeWarning();
    };
  });
}

/* 
  REMOVE WARNING
 */
function removeWarning() {
  const existing = document.getElementById("dtective-warning");
  if (existing) existing.remove();
}