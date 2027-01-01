// Tindahan POS phone page: a tiny service worker, only so the phone can show alerts (Android shows them only through
// a service worker). Tapping an alert opens the phone page. It caches nothing.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
// A day off or a shift swap waiting for the owner (tag off.<store>.<id> or swap.<store>.<id>) gets Approve and Decline buttons;
// a supplier price rise (rise.<store>.<delivery>) gets Raise prices and Keep prices; a cost fixed by staff (cfix.<store>.<entry>)
// gets Keep and Undo; a new price waiting for the owner (price.<store>.<request>) gets Approve and Decline.
const ASK = /^(off|swap|rise|cfix|price)\.[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/;
// Push alerts from the store computers (through the website's /api/push), even with the browser closed.
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  const tag = d.tag || "";
  e.waitUntil(self.registration.showNotification(d.title || "Tindahan POS", {body: d.body || "", tag: tag || undefined, icon: "icon.png", data: {tag},
    ...(ASK.test(tag) ? {actions: tag.startsWith("rise.") ? [{action: "ok", title: "Raise prices"}, {action: "no", title: "Keep prices"}] : tag.startsWith("cfix.") ? [{action: "ok", title: "Keep"}, {action: "no", title: "Undo"}] : [{action: "ok", title: "Approve"}, {action: "no", title: "Decline"}]} : {})}));
});
// A button opens the phone page with ?decide=<tag>.<ok|no>; the owner confirms there with one more tap.
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const tag = (e.notification.data || {}).tag || "", url = (e.action === "ok" || e.action === "no") && ASK.test(tag) ? "./?decide=" + encodeURIComponent(tag + "." + e.action) : null;
  e.waitUntil(self.clients.matchAll({type: "window"}).then(list => {
    if (!url) return list.length ? list[0].focus() : self.clients.openWindow("./");
    return list.length ? list[0].navigate(url).then(c => (c || list[0]).focus()).catch(() => self.clients.openWindow(url)) : self.clients.openWindow(url);
  }));
});
