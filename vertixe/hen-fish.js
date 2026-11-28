(function () {
  var button = document.getElementById("hen-fish-egg");
  var note = document.getElementById("hen-fish-note");
  if (!button || !note) return;

  button.addEventListener("click", function () {
    note.textContent = "You found Hen-Fish. The black-and-white kitten was napping on the Transformation Core.";
    button.classList.add("is-found");
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Hen-Fish, the hidden kitten");
  });
})();
