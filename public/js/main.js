import { api } from "./api.js";

const el = document.getElementById("health");

api
  .getHealth()
  .then((health) => {
    const migrations = health.migrations.join(", ") || "none";
    el.textContent = health.ok
      ? `API OK. Migrations applied: ${migrations}.`
      : "API not healthy.";
  })
  .catch((error) => {
    el.textContent = error.code === "signed_out" ? "Signed out, reload." : "API not reachable.";
  });
