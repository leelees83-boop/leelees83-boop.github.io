/* sync.js — 배포 전에 화면 쪽 catalog.js · dalcore.js 를 functions/ 로 복사 (firebase.json predeploy 가 자동으로 부름) */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "..");
["catalog.js", "dalcore.js"].forEach((f) => { fs.copyFileSync(path.join(root, f), path.join(__dirname, f)); console.log("copied", f); });
