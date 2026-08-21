(function () {
  const TRAFFIC_KEY = "fk_portfolio_traffic_v1";

  function initialTraffic() {
    return {
      totalViews: 0,
      pages: {},
      referrers: {},
      devices: {},
      daily: {},
      events: []
    };
  }

  function readTraffic() {
    try {
      return { ...initialTraffic(), ...JSON.parse(localStorage.getItem(TRAFFIC_KEY)) };
    } catch (error) {
      console.warn("Could not read traffic data", error);
      return initialTraffic();
    }
  }

  function writeTraffic(data) {
    localStorage.setItem(TRAFFIC_KEY, JSON.stringify(data));
  }

  function deviceType() {
    const width = window.innerWidth;
    if (width < 768) return "mobile";
    if (width < 1100) return "tablet";
    return "desktop";
  }

  function increment(bucket, key) {
    bucket[key] = (bucket[key] || 0) + 1;
  }

  function trackPageView(label) {
    const data = readTraffic();
    const path = label || window.location.pathname || "/";
    const day = new Date().toISOString().slice(0, 10);
    const referrer = document.referrer ? new URL(document.referrer).hostname : "direct";

    data.totalViews += 1;
    increment(data.pages, path);
    increment(data.daily, day);
    increment(data.referrers, referrer);
    increment(data.devices, deviceType());
    data.lastVisit = new Date().toISOString();

    writeTraffic(data);
  }

  function trackEvent(name, payload) {
    const data = readTraffic();
    data.events.unshift({
      name,
      payload: payload || {},
      path: window.location.pathname || "/",
      at: new Date().toISOString()
    });
    data.events = data.events.slice(0, 80);
    writeTraffic(data);
  }

  function clearTraffic() {
    localStorage.removeItem(TRAFFIC_KEY);
  }

  document.addEventListener("DOMContentLoaded", () => {
    trackPageView();
    document.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => {
        const href = link.getAttribute("href") || "";
        if (href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) {
          trackEvent("outbound_click", { href });
        }
      });
    });
  });

  window.PortfolioAnalytics = {
    getTraffic: readTraffic,
    trackPageView,
    trackEvent,
    clearTraffic
  };
})();
