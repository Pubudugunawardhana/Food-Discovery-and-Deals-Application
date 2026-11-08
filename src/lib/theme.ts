export const THEME_KEY = "og:theme";

/**
 * Runs in <head> before the page paints, so a saved dark theme never flashes light.
 * Without a saved choice, globals.css follows the device setting.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;
