// Tiny static server for the Oh Shit! PWA
const http = require("http");
const fs = require("fs");
const path = require("path");
const ROOT = __dirname;
const TYPES = { ".html":"text/html", ".js":"text/javascript", ".json":"application/json",
  ".webmanifest":"application/manifest+json", ".png":"image/png", ".css":"text/css" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  let rel = path.normalize(p);
  while (rel.startsWith("..")) rel = rel.slice(2);
  const file = path.join(ROOT, rel);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
                         "Cache-Control": "no-cache" });
    res.end(data);
  });
}).listen(8042, "0.0.0.0", () => console.log("Oh Shit! PWA on http://0.0.0.0:8042"));