// BONUS: a tiny Express server with a /hello route.
// Run locally:  npm install   then   npm start   and open http://localhost:3000
// (GitHub Pages only hosts static files, so this server is for local testing.)

const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// Allow the page to call the API even if opened from another port
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

// The /hello route that app.js calls with fetch()
app.get("/hello", (req, res) => {
  res.json({ message: "Hello from Pyrisse's shop server! 🕯️" });
});

// Also serve the website files (index.html, style.css, app.js)
app.use(express.static(__dirname));

app.listen(PORT, () => console.log(`Pyrisse's shop running at http://localhost:${PORT}`));
