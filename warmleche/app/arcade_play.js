/* Arcade play overlay: walk up to the MU STAR cabinet, press E / tap the prompt, pick a game.
   Games are the band's own self-contained pages in games/, shown in an iframe. app.js calls window.ARCNEAR(distance) every frame. */
(function(){
  var GAMES=[
    {f:"games/howl.html",t:"HOWL!",d:"Hop the palms, drop coconuts on the fat cats.",c:"#f2c230"},
    {f:"games/spider-web.html",t:"Howl Spider Web",d:"Drop gems, the spider spins a web between them.",c:"#d84c86"},
    {f:"games/kitty-clouds.html",t:"Kitty Clouds",d:"Bounce the cat up the clouds, grab fish and diamonds.",c:"#7fd4d8"},
    {f:"games/warm-leche-underground.html",t:"Warm Leche Underground",d:"Run the cave, stomp crabs, grab stars, reach the stage.",c:"#4aa8b4"}
  ];
  var css=document.createElement("style");
  css.textContent="#arcgo{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:40;font:700 15px ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#12204a;background:#f2c230;border:3px solid #12204a;border-radius:10px;padding:12px 18px;box-shadow:0 4px 0 #12204a;cursor:pointer}"+
  "#arcgo[hidden],#arcov[hidden],#arcov [hidden]{display:none!important}"+
  "#arcov{position:fixed;inset:0;z-index:60;background:rgba(8,10,30,.94);display:flex;flex-direction:column;font:14px ui-monospace,Menlo,monospace;color:#fff}"+
  "#arcbar{display:flex;align-items:center;gap:10px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#2f538c;border-bottom:3px solid #12204a}"+
  "#arcbar b{flex:1;font-size:16px;letter-spacing:.12em}"+
  "#arcov button{font:700 13px ui-monospace,Menlo,monospace;color:#12204a;background:#fff;border:2px solid #12204a;border-radius:8px;padding:8px 12px;cursor:pointer}"+
  "#arcmenu{flex:1;overflow:auto;display:flex;flex-wrap:wrap;gap:16px;align-content:safe center;justify-content:center;padding:20px}"+
  "#arcmenu button{width:260px;text-align:left;padding:10px 10px 14px;border-width:3px;box-shadow:0 5px 0 #12204a;display:flex;flex-direction:column;gap:8px}"+
  "#arcmenu button img{display:block;width:100%;aspect-ratio:8/5;object-fit:cover;border:2px solid #12204a;border-radius:5px;background:#12204a}#arcmenu button span,#arcmenu button small{padding:0 4px}"+
  "#arcmenu button span{font-size:19px;letter-spacing:.04em}#arcmenu button small{font:500 12px/1.4 ui-monospace,Menlo,monospace;color:#12204a}"+
  "#arcfr{flex:1;min-height:0;display:flex;justify-content:center;background:#000}#arcfr iframe{border:0;width:100%;max-width:1000px;height:100%;background:#000}";
  document.head.appendChild(css);
  var go=document.createElement("button");go.id="arcgo";go.hidden=true;go.textContent="▶ PLAY ARCADE  [E]";
  var ov=document.createElement("div");ov.id="arcov";ov.hidden=true;
  ov.innerHTML='<div id="arcbar"><button id="arcback" hidden>← Games</button><b>MU STAR ARCADE</b><button id="arcx">✕ Exit</button></div><div id="arcmenu"></div><div id="arcfr" hidden></div>';
  function mount(){document.body.appendChild(go);document.body.appendChild(ov);
    var menu=ov.querySelector("#arcmenu");
    GAMES.forEach(function(g){var b=document.createElement("button");b.style.background=g.c;var im=document.createElement("img");im.alt="";im.src=g.f.replace("games/","games/thumbs/").replace(".html",".jpg");b.appendChild(im);var s=document.createElement("span");s.textContent=g.t;var d=document.createElement("small");d.textContent=g.d;b.appendChild(s);b.appendChild(d);b.addEventListener("click",function(){play(g)});menu.appendChild(b)});
    ov.querySelector("#arcx").addEventListener("click",close);ov.querySelector("#arcback").addEventListener("click",showMenu);go.addEventListener("click",open)}
  var near=false,isOpen=false;
  function fr(){return ov.querySelector("#arcfr")}
  function stop(){var f=fr();while(f.firstChild)f.removeChild(f.firstChild);f.hidden=true}
  function showMenu(){stop();ov.querySelector("#arcmenu").hidden=false;ov.querySelector("#arcback").hidden=true;var b=ov.querySelector("#arcmenu button");b&&b.focus()}
  function open(){if(isOpen)return;isOpen=true;window.ARCADE_OPEN=true;go.hidden=true;ov.hidden=false;showMenu();window.dispatchEvent(new Event("blur"))}
  function close(){stop();isOpen=false;window.ARCADE_OPEN=false;ov.hidden=true;go.hidden=!near;go.blur()}
  function play(g){stop();var f=fr(),i=document.createElement("iframe");i.title=g.t;i.setAttribute("allow","autoplay; fullscreen");i.src=g.f;i.addEventListener("load",function(){try{i.contentWindow.focus();i.contentWindow.addEventListener("keydown",function(e){if(e.code==="Escape")showMenu()})}catch(_){}});
    ov.querySelector("#arcmenu").hidden=true;ov.querySelector("#arcback").hidden=false;f.hidden=false;f.appendChild(i)}
  window.ARCNEAR=function(d){var n=d<2.6;if(n!==near){near=n;if(!isOpen)go.hidden=!n}};
  window.addEventListener("keydown",function(e){
    if(isOpen){if(e.code==="Escape"){fr().hidden?close():showMenu();e.preventDefault()}e.stopPropagation();return}
    if(near&&e.code==="KeyE"&&!e.repeat){open();e.preventDefault();e.stopPropagation()}
  },true);
  document.body?mount():document.addEventListener("DOMContentLoaded",mount);
})();
