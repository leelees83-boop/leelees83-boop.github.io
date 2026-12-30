/* sync.js — 배포 전에 화면 쪽 catalog.js · dalcore.js · config.js(푸시 공개 키) · content.js(카드 이름·한 줄) 를 functions/ 로 복사 (firebase.json predeploy 가 자동으로 부름) */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "..");
["catalog.js", "dalcore.js", "config.js", "content.js"].forEach((f) => { fs.copyFileSync(path.join(root, f), path.join(__dirname, f)); console.log("copied", f); });
