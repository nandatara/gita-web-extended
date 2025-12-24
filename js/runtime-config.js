(() => {
  const isLocal =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";

  const params = new URLSearchParams(location.search);
  const override = params.get("assets"); // "local" or "cdn"

  const useLocal =
    override === "local" ? true :
    override === "cdn" ? false :
    isLocal;

  window.RUNTIME_CONFIG = {
    DATA_BASE_URL: useLocal ? "./data" : "https://idyllic-monstera-f8004a.netlify.app",
    AUDIO_BASE_URL: useLocal ? "" : "https://cozy-sorbet-09ae9e.netlify.app",
  };
})();
