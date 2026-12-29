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
    DATA_BASE_URL: useLocal ? "./data" : "https://nandatara.github.io/gita-data",   // the repository gita-data (GitHub Pages)
    AUDIO_BASE_URL: useLocal ? "" : "https://nandatara.github.io/gita-audio",  // the repository gita-audio, folder audio/
  };
})();
