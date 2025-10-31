import express from "express";
import cors from "cors";
import dns from "dns";

const app = express();
app.use(cors());
app.use(express.static("public"));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get("/", (req, res) => {
  res.sendFile(process.cwd() + "/public/index.html");
});

let counter = 1;
const urlToId = new Map(); 
const idToUrl = new Map(); 

function validateUrl(input) {
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { ok: false, reason: "parse" };
  }
  
  if (!/^https?:$/.test(parsed.protocol)) {
    return { ok: false, reason: "protocol" };
  }
  
  if (!parsed.hostname) return { ok: false, reason: "host" };
  return { ok: true, url: parsed };
}

app.post("/api/shorturl", (req, res) => {
  const input = req.body.url;

  const check = validateUrl(input);
  if (!check.ok) {
    return res.json({ error: "invalid url" });
  }

  const hostname = check.url.hostname;

  dns.lookup(hostname, (err) => {
    if (err) {
      return res.json({ error: "invalid url" });
    }

    if (urlToId.has(check.url.href)) {
      const existingId = urlToId.get(check.url.href);
      return res.json({ original_url: check.url.href, short_url: existingId });
    }

    const id = counter++;
    urlToId.set(check.url.href, id);
    idToUrl.set(id, check.url.href);

    return res.json({ original_url: check.url.href, short_url: id });
  });
});

app.get("/api/shorturl/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || !idToUrl.has(id)) {
    return res.status(404).json({ error: "No short URL found" });
  }
  const target = idToUrl.get(id);
  return res.redirect(target);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 URL Shortener running on http://localhost:${PORT}`));
