// On phones every table is shown as a stack of cards (see index.css). Each cell
// needs its column heading for that, so copy it onto the cell as rows appear.
export function watchTables(root) {
  const label = () => {
    root.querySelectorAll("table").forEach((table) => {
      const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
      table.querySelectorAll("tbody tr").forEach((tr) => {
        [...tr.children].forEach((td, i) => {
          const text = td.colSpan > 1 ? "" : heads[i] || "";
          if (td.dataset.label !== text) td.dataset.label = text;
        });
      });
    });
  };
  label();
  const observer = new MutationObserver(label);
  observer.observe(root, { childList: true, subtree: true });
  return () => observer.disconnect();
}
