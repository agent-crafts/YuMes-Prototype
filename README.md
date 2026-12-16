# YuMes Prototype

Static V0.1 design lab. Run `python -m http.server 8000` and open http://localhost:8000. HTML pages, shared original YuMes CSS, page-specific JavaScript, mock data and local storage. No backend, real authentication or model execution. Use fictional data only. See docs/design-decisions.md. Browser visual parity and interaction testing pending.

## Publishing

Enable Settings → Pages → Build and deployment → Source → GitHub Actions. Merge the deployment PR; the workflow publishes on pushes to main or manual dispatch. Expected URL: https://agent-crafts.github.io/YuMes-Prototype/ (not live until deployment succeeds). PRs run static validation only. No real data or credentials belong in this public prototype.
