/**
 * Embed loader v1 (~2KB, dependency-free, async, non-blocking).
 *
 * Usage: <script src="https://<host>/embed/v1.js"
 *   data-public-id="<publicId>" data-position="right" async></script>
 *
 * Renders a launcher button; on first open it injects an iframe pointed
 * at the hosted page (?embed=1 minimal chrome) and phones home once so
 * the dashboard can confirm the installation.
 */
const LOADER_JS = `(function(){var s=document.currentScript;if(!s)return;var id=s.getAttribute("data-public-id");if(!id||/[^A-Za-z0-9_-]/.test(id))return;var base=s.src.split("/embed/")[0]||"";var pos=s.getAttribute("data-position")==="left"?"left":"right";var opened=false;function el(tag,css){var n=document.createElement(tag);n.setAttribute("style",css);return n}var btn=el("button",(pos==="left"?"left:20px;":"right:20px;")+"position:fixed;bottom:20px;z-index:2147483647;width:56px;height:56px;border-radius:50%;border:none;cursor:pointer;background:#18181b;color:#fff;font-size:24px;font-weight:700;font-family:system-ui,sans-serif;line-height:1;box-shadow:0 4px 14px rgba(0,0,0,.25)");btn.setAttribute("aria-label","Open chat");btn.textContent="P";var frame=null;function ping(){try{var h=location.hostname||"";fetch(base+"/api/embed/ping",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({publicId:id,host:h}),keepalive:true}).catch(function(){})}catch(e){}}btn.onclick=function(){if(!frame){frame=el("iframe",(pos==="left"?"left:20px;":"right:20px;")+"position:fixed;bottom:88px;z-index:2147483647;width:min(380px,calc(100vw - 40px));height:min(560px,calc(100vh - 120px));border:1px solid #e4e4e7;border-radius:12px;background:#fff;box-shadow:0 8px 30px rgba(0,0,0,.2)");frame.src=base+"/c/"+encodeURIComponent(id)+"?embed=1";frame.title="Chat";document.body.appendChild(frame);if(!opened){opened=true;ping()}}else{frame.style.display=frame.style.display==="none"?"":"none"}};document.body.appendChild(btn)})();`;

export function getEmbedLoader(): string {
  return LOADER_JS;
}
