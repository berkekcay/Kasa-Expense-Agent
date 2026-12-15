// The inline script that runs in <head> before the first paint: it applies the saved theme and
// language, so a dark-theme user never sees a white flash. It lives in its own module without
// "use client" because the root layout is a server component: a string imported from a client
// module arrives there as a reference, not as text.

export const THEME_KEY = "kasa.theme";
export const LOCALE_KEY = "kasa.locale";

/** Keep it tiny and dependency free. */
export const BOOT_SCRIPT = [
  `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
  `try{var l=localStorage.getItem("${LOCALE_KEY}");if(l!=="en"&&l!=="tr")l=(navigator.language||"").toLowerCase().indexOf("tr")===0?"tr":"en";document.documentElement.lang=l}catch(e){}`,
].join(";");
