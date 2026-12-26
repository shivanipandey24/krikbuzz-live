const fs = require("fs");
const path = require("path");

const source = path.join(__dirname, "data", "state-dependent-production-model.json");
const destinationDir = path.join(__dirname, "dist", "data");
const destination = path.join(destinationDir, "state-dependent-production-model.json");

fs.mkdirSync(destinationDir, { recursive: true });
fs.copyFileSync(source, destination);

console.log("Production model copied successfully.");
