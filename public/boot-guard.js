/*
 * Last-resort boot guard.
 *
 * Runs before the application bundle. If a script fails to load, an uncaught
 * error happens, or React has not mounted after 15 seconds, it replaces the
 * black screen with a readable message so a device can be diagnosed without
 * developer tools. Written in ES5 on purpose.
 */
(function () {
  var shown = false;

  function show(detail) {
    if (shown) return;
    var root = document.getElementById("root");
    if (root && root.childElementCount > 0) return;
    shown = true;
    var box = document.createElement("div");
    box.setAttribute(
      "style",
      "position:fixed;inset:0;z-index:2147483647;background:#070b14;color:#e7ecf6;font:16px/1.7 system-ui,sans-serif;padding:24px;overflow:auto",
    );
    box.innerHTML =
      "<h1 style='font-size:20px;margin:0 0 10px'>AIWatch could not start</h1>" +
      "<p style='margin:0 0 10px;color:#9aa8bf'>The bundled application failed to load. Reinstall the APK; if the problem persists send the text below to bashar.a.salman@outlook.com.</p>" +
      "<p dir='rtl' style='margin:0 0 10px;color:#9aa8bf'>تعذّر تشغيل التطبيق. أعد تثبيت الحزمة، وإن استمرت المشكلة أرسل النص أدناه إلى bashar.a.salman@outlook.com.</p>" +
      "<pre style='white-space:pre-wrap;color:#fca5a5;font-size:12px;margin:0'></pre>";
    var pre = box.getElementsByTagName("pre")[0];
    pre.textContent = detail || "The app did not render within 15 seconds.";
    document.body.appendChild(box);
  }

  window.addEventListener(
    "error",
    function (event) {
      var target = event && event.target;
      if (
        target &&
        target !== window &&
        (target.tagName === "SCRIPT" || target.tagName === "LINK")
      ) {
        show("Failed to load " + (target.src || target.href));
        return;
      }
      show(event && event.message ? event.message : "Unknown error");
    },
    true,
  );

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event && event.reason;
    show(reason ? String(reason) : "Unhandled rejection");
  });

  window.setTimeout(function () {
    show("");
  }, 15000);
})();
