// Pages are fully rendered at build time; this only keeps the footer year current.
document.querySelectorAll('[data-year]').forEach(node => { node.textContent = new Date().getFullYear(); });
