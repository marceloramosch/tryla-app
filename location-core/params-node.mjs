// Lee model-params.json del disco (solo Node: run.mjs, pruebas, scripts). El navegador usa fetch().
import { readFileSync } from "node:fs";
export const params = JSON.parse(readFileSync(new URL("./model-params.json", import.meta.url), "utf8"));
