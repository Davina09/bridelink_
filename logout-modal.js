/* BrideLink - Logout Confirmation Popup
   Pasang file ini di halaman vendor yang memiliki link Keluar.
   Link yang diarahkan ke login.html atau memiliki class logout akan ditangkap.
*/
document.addEventListener("DOMContentLoaded", function () {
  const logoutLinks = document.querySelectorAll(
    'a.logout, .sidebar-bottom a[href*="login-vendor.html"], .sidebar-menu a[href*="login-vendor.html"], a[href*="logout"]'
  );
  if (!logoutLinks.length) return;

  const overlay = document.createElement("div");
  overlay.className = "logout-modal-overlay";
  overlay.id = "logoutModal";
  overlay.innerHTML = `
    <section class="logout-modal" role="dialog" aria-modal="true"
             aria-labelledby="logoutModalTitle" aria-describedby="logoutModalText">
      <div class="logout-modal-icon" aria-hidden="true">↪</div>
      <h2 id="logoutModalTitle">Keluar dari BrideLink?</h2>
      <p id="logoutModalText">Apakah kamu yakin ingin mengakhiri sesi dan keluar dari akun vendor?</p>
      <div class="logout-modal-actions">
        <button type="button" class="logout-cancel" id="cancelLogout">Batal</button>
        <button type="button" class="logout-confirm" id="confirmLogout">Ya, Keluar</button>
      </div>
    </section>`;
  document.body.appendChild(overlay);

  let destination = "login-vendor.html";
  const close = () => {
    overlay.classList.remove("show");
    document.body.style.overflow = "";
  };
  const open = (href) => {
    destination = href || "login-vendor.html";
    overlay.classList.add("show");
    document.body.style.overflow = "hidden";
    document.getElementById("cancelLogout").focus();
  };

  logoutLinks.forEach(link => {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      open(this.getAttribute("href"));
    });
  });

  document.getElementById("cancelLogout").addEventListener("click", close);
  document.getElementById("confirmLogout").addEventListener("click", function () {
    window.location.href = destination;
  });
  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && overlay.classList.contains("show")) close();
  });
});
