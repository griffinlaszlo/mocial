/* UI clean-up: one character picker, grouped actions, short first-run hint + "?" help.
   Only rearranges the page's existing buttons (same elements, same ids), so app.js keeps working unchanged. */
(function(){
  var $=function(s){return document.querySelector(s)}, top=$(".top"), moves=$(".moves"), hint=$("#hint");
  if(!top||!moves||!hint)return;
  function mk(tag,props,kids){var e=document.createElement(tag);for(var k in props||{}){if(k==="text")e.textContent=props[k];else if(k==="html")e.innerHTML=props[k];else e.setAttribute(k,props[k])}(kids||[]).forEach(function(c){e.appendChild(c)});return e}
  var pops=[];
  function closeAll(except){pops.forEach(function(p){if(p!==except&&!p.el.hidden){p.el.hidden=true;p.btn&&p.btn.setAttribute("aria-expanded","false")}})}
  function place(p){if(!p.btn)return;var r=p.btn.getBoundingClientRect(),el=p.el;el.style.left="0px";el.style.top="";el.style.bottom="";
    var w=el.offsetWidth,x=Math.max(10,Math.min(r.left,innerWidth-w-10));el.style.left=x+"px";
    if(p.up)el.style.bottom=(innerHeight-r.top+6)+"px";else el.style.top=(r.bottom+6)+"px"}
  function popover(btn,el,up){var p={btn:btn,el:el,up:up};pops.push(p);el.hidden=true;document.body.appendChild(el);
    if(btn){btn.setAttribute("aria-expanded","false");btn.addEventListener("click",function(e){e.stopPropagation();var open=el.hidden;closeAll(p);el.hidden=!open;btn.setAttribute("aria-expanded",open);open&&place(p)})}
    el.addEventListener("click",function(e){e.stopPropagation()});return p}
  document.addEventListener("click",function(){closeAll()});
  document.addEventListener("pointerdown",function(e){if(e.target&&e.target.tagName==="CANVAS")closeAll()});
  addEventListener("resize",function(){closeAll()});
  moves.addEventListener("scroll",function(){closeAll()});

  /* 1. character picker: same pattern as the deck picker (arrows, turning preview, name, Choose) */
  var CH=[["behrad","Behrad"],["gross","Gross"],["taber_hoodie","Taber"],["taber_vest","Taber (vest)"],["manny_hoodie","Manny"],["manny_coat","Manny (coat)"]].filter(function(c){return document.querySelector('[data-char="'+c[0]+'"]')});
  var NF=72,ci=0,craf=0,stash=mk("div",{hidden:""});document.body.appendChild(stash);
  CH.forEach(function(c){stash.appendChild(document.querySelector('[data-char="'+c[0]+'"]'));(new Image).src="chars/"+c[0]+".webp"});
  var cbtn=mk("button",{id:"charbtn","class":"menubtn","aria-haspopup":"true",text:"Character"}),
      cprev=mk("button",{id:"chprev","aria-label":"Previous character",text:"\u25C0"}),cnext=mk("button",{id:"chnext","aria-label":"Next character",text:"\u25B6"}),
      cview=mk("div",{id:"chview"}),cname=mk("div",{id:"chname"}),cchoose=mk("button",{id:"chchoose",text:"Choose"}),
      cpanel=mk("div",{id:"charpick","class":"pop"},[cprev,cview,cnext,cname,cchoose]);
  top.insertBefore(cbtn,$("#status"));var cpop=popover(cbtn,cpanel,false);
  function cur(){var b=document.querySelector('[data-char][aria-pressed="true"]');for(var k=0;k<CH.length;k++)if(b&&CH[k][0]===b.dataset.char)return k;return 0}
  function cshow(){cview.style.backgroundImage='url("chars/'+CH[ci][0]+'.webp")';cname.textContent=CH[ci][1];cchoose.textContent=ci===cur()?"Playing":"Choose"}
  function cstep(d){ci=(ci+d+CH.length)%CH.length;cshow()}
  function cpick(){var b=document.querySelector('[data-char="'+CH[ci][0]+'"]');closeAll();b&&b.click()}
  function ctick(t){if(cpanel.hidden){craf=0;return}var f=Math.floor(t/1000/4.5*NF)%NF;cview.style.backgroundPosition=(-(f%36)*120)+"px "+(-Math.floor(f/36)*190)+"px";craf=requestAnimationFrame(ctick)}
  cbtn.addEventListener("click",function(){if(!cpanel.hidden){ci=cur();cshow();craf||(craf=requestAnimationFrame(ctick))}});
  cprev.addEventListener("click",function(){cstep(-1)});cnext.addEventListener("click",function(){cstep(1)});cchoose.addEventListener("click",cpick);
  function syncChar(){cbtn.textContent=CH.length?CH[cur()][1]:"Character"}
  CH.forEach(function(c){new MutationObserver(syncChar).observe(document.querySelector('[data-char="'+c[0]+'"]'),{attributes:true,attributeFilter:["aria-pressed"]})});syncChar();
  addEventListener("keydown",function(e){if(cpanel.hidden||window.ARCADE_OPEN)return;
    if(e.code==="ArrowLeft")cstep(-1);else if(e.code==="ArrowRight")cstep(1);else if(e.code==="Enter"||e.code==="Space")cpick();else return;e.preventDefault();e.stopPropagation()},true);

  /* place switch: lamp world <-> backyard (app.js exposes window.WORLD) */
  var pbtn=mk("button",{id:"placebtn","aria-label":"Switch place"}),pmq=matchMedia("(max-width:480px)");
  function psync(){var w=window.WORLD?window.WORLD():0;pbtn.textContent=(pmq.matches?"":"Place: ")+(w===2?"Studio":w?"Ranch":"Lamp world");pbtn.hidden=!window.WORLD}
  pbtn.addEventListener("click",function(){closeAll();window.WORLD&&window.WORLD((window.WORLD()+1)%(window.BY_STIN?3:2));psync();var c=document.querySelector("#stage canvas");c&&c.focus()});
  top.insertBefore(pbtn,$("#status"));psync();addEventListener("load",psync);setTimeout(psync,1500);setInterval(psync,700);pmq.addEventListener&&pmq.addEventListener("change",psync);

  /* camera + help live at the top right */
  var cam=$("#cam"),hbtn=mk("button",{id:"helpbtn","aria-label":"All controls",text:"?"});
  if(cam){top.appendChild(cam);var mq=matchMedia("(max-width:480px)"),cl=function(){cam.textContent=mq.matches?"Front":"Front view"};cl();mq.addEventListener&&mq.addEventListener("change",cl)}top.appendChild(hbtn);

  /* 2. actions (user 2026-11-26): the Actions button opens a pop-up select screen - the available actions float in a ring over one semi-transparent circle, each shown as the real object from the world with a label; the highlighted one is blue, the one in use yellow. Arrow keys move, Enter picks, Esc or a tap outside closes. It only clicks the page's own action buttons (same elements, same ids), which are kept in a hidden stash, so app.js is unchanged. */
  var abtn=mk("button",{id:"actbtn","class":"menubtn","aria-haspopup":"true",text:"Actions"}),astash=mk("div",{hidden:""}),acts=[];document.body.appendChild(astash);
  ["golf","frisbee","jump","landing","smoke","sing"].forEach(function(id){var b=document.getElementById(id);if(!b)return;acts.push(b);astash.appendChild(b)});
  moves.insertBefore(abtn,$("#ollie"));
  var skb=$("#skate"),wheel=mk("div",{id:"actwheel",hidden:"",role:"dialog","aria-label":"Choose an action"}),wpanel=mk("div",{"class":"aw-panel"}),wtitle=mk("div",{"class":"aw-title",text:"Actions"});
  wheel.appendChild(wpanel);document.body.appendChild(wheel);
  /* icons (user 2026-11-26, second pass): the real objects from the world, rendered from the game's own models into icons/act_*.png - skateboard, golf club, frisbee, scooter, the patio ashtray (smoke), a studio monitor (sing). Jump and Landing have no object, so they show the current character (icons/char_*.png, cut out of his picker sprite). */
  var IMG={skate:"skate",golf:"golf",smoke:"smoke",sing:"mic",frisbee:"frisbee",scooter:"scooter"},
      /* Smoke shows each character's own thing (user 2026-11-26): Gross the slim pack + lighter, Behrad the joint, Manny the bong, Taber the vape; anyone else the patio ashtray. Sing is the studio mic. */
      SMK={gross:"pack",behrad:"joint",manny_hoodie:"bong",manny_coat:"bong",taber_hoodie:"geekbar",taber_vest:"geekbar"};
  function curChar(){var b=document.querySelector('[data-char][aria-pressed="true"]');return b?b.dataset.char:(CH[0]&&CH[0][0])}
  /* Skate shows a different board every time the menu opens (user 2026-11-26): one of the seven decks, never the same twice running */
  var DECKS=["team","face","sky","oso","knuckles","pinkblue","centipede","polka"],lastDeck=-1;
  function nextDeck(){var k;do{k=Math.floor(Math.random()*DECKS.length)}while(k===lastDeck);lastDeck=k;return "deck_"+DECKS[k]}
  function icon(k){var e;if(IMG[k]){var f=k==="smoke"&&SMK[curChar()]||(k==="skate"?nextDeck():IMG[k]);e=mk("img",{"class":"aw-ico",src:"icons/act_"+f+".png",alt:"",draggable:"false"})}else{e=mk("img",{"class":"aw-ico aw-char"+(k==="jump"?" aw-jump":""),src:"icons/char_"+(curChar()||"behrad")+".png?v=2",alt:"",draggable:"false"})}return e}
  ["golf","smoke","mic","frisbee","scooter","pack","joint","bong","geekbar"].concat(DECKS.map(function(d){return "deck_"+d})).forEach(function(k){(new Image).src="icons/act_"+k+".png"});
  function isGross(){var b=document.querySelector('[data-char][aria-pressed="true"]');return !!b&&b.dataset.char==="gross"}
  /* the scooter is one of Gross's "decks": start skating, open the deck picker and step to it */
  function scooter(){var tries=0,steps=0,first=null;if(skb&&skb.getAttribute("aria-pressed")!=="true")skb.click();(function go(){var db=$("#deckbtn"),pick=$("#deckpick"),nm=$("#dkname"),nx=$("#dknext"),ch=$("#dkchoose");if(!db||!pick||!nm||!nx||!ch)return;if(db.hidden){if(++tries<80)setTimeout(go,120);return}if(++steps>40)return;if(pick.hidden){db.click();setTimeout(go,120);return}if(/scooter/i.test(nm.textContent)){ch.click();return}if(first===null)first=nm.textContent;else if(nm.textContent===first){db.click();return}nx.click();setTimeout(go,60)})()}
  function items(){var L=[];function add(key,label,btn,fn){L.push({key:key,label:label,on:!!btn&&btn.getAttribute("aria-pressed")==="true",go:fn||function(){btn.click()}})}
    if(skb&&!skb.hidden)add("skate","Skate",skb);
    /* Landing is left out on purpose (user 2026-11-26): it plays by itself when a character appears */[["golf","golf"],["smoke","smoke"],["sing","sing"],["frisbee","frisbee"],["jump","jump"]].forEach(function(a){var b=document.getElementById(a[0]);if(!b||b.hidden)return;
      add(a[1],b.textContent.trim()||a[0],b)});
    if(window.PKHAS&&window.PKHAS("vespa")&&skb&&!skb.hidden)add("scooter","Scooter",null,scooter);return L}
  var wsel=0,wlist=[],wels=[];
  function wmark(){wels.forEach(function(e,k){e.classList.toggle("sel",k===wsel)})}
  function wopen(){wlist=items();if(!wlist.length)return;closeAll();wpanel.textContent="";wels=[];var n=wlist.length;wsel=0;
    wlist.forEach(function(it,k){var a=-Math.PI/2+k/n*Math.PI*2,rx=n<3?22:33,ry=n<3?0:33,fl=mk("div",{"class":"aw-float"},[icon(it.key)]),b=mk("button",{"class":"aw-item"+(it.on?" on":""),type:"button"},[fl,mk("span",{text:it.label})]);fl.style.animationDelay=(-k*.47)+"s";
      b.style.left=(50+Math.cos(a)*rx)+"%";b.style.top=(50+Math.sin(a)*ry)+"%";b.addEventListener("click",function(e){e.stopPropagation();wclose();it.go()});b.addEventListener("pointerenter",function(){wsel=k;wmark()});
      if(it.on)wsel=k;wpanel.appendChild(b);wels.push(b)});
    wmark();wheel.hidden=false;abtn.setAttribute("aria-expanded","true")}
  function wclose(){if(wheel.hidden)return;wheel.hidden=true;abtn.setAttribute("aria-expanded","false");var c=document.querySelector("#stage canvas");c&&c.focus()}
  abtn.setAttribute("aria-expanded","false");abtn.addEventListener("click",function(e){e.stopPropagation();wheel.hidden?wopen():wclose()});
  wheel.addEventListener("click",function(e){e.stopPropagation();if(e.target===wheel)wclose()});
  addEventListener("keydown",function(e){if(wheel.hidden||window.ARCADE_OPEN)return;var n=wlist.length;
    if(e.code==="ArrowRight"||e.code==="ArrowDown"||e.code==="KeyD"||e.code==="KeyS")wsel=(wsel+1)%n;else if(e.code==="ArrowLeft"||e.code==="ArrowUp"||e.code==="KeyA"||e.code==="KeyW")wsel=(wsel+n-1)%n;else if(e.code==="Enter"||e.code==="Space"){var it=wlist[wsel];wclose();it&&it.go()}else if(e.code==="Escape")wclose();else return;wmark();e.preventDefault();e.stopPropagation()},true);
  function syncAct(){abtn.hidden=acts.every(function(b){return b.hidden||b.id==="landing"})&&(!skb||skb.hidden);abtn.classList.toggle("on",acts.concat(skb?[skb]:[]).some(function(b){return b.getAttribute("aria-pressed")==="true"}));if(abtn.hidden)wclose()}
  acts.concat(skb?[skb]:[]).forEach(function(b){new MutationObserver(syncAct).observe(b,{attributes:true,attributeFilter:["hidden","aria-pressed"]})});syncAct();

  /* 2b. joystick (user 2026-11-26): on touch screens a thumb stick replaces the four arrow buttons. It only presses and releases those same hidden arrow buttons, so walking and turning behave exactly as before: push up to walk, down to back up, sideways to turn; diagonals do both. Add ?joy=1 to the address to try it with a mouse. */
  (function(){var pad=$(".pad");if(!pad)return;var coarse=matchMedia("(pointer: coarse)"),force=/[?&]joy=1/.test(location.search);
    var joy=mk("div",{id:"joy","aria-label":"Move"}),knob=mk("div",{id:"joyknob"});joy.appendChild(knob);document.body.appendChild(joy);
    var st={up:false,down:false,left:false,right:false},pid=null,R=46;
    function set(k,on){if(st[k]===on)return;st[k]=on;var b=pad.querySelector('[data-key="'+k+'"]');if(!b)return;try{b.dispatchEvent(new PointerEvent(on?"pointerdown":"pointerup",{bubbles:true,cancelable:true}))}catch(e){var ev=document.createEvent("Event");ev.initEvent(on?"pointerdown":"pointerup",true,true);b.dispatchEvent(ev)}}
    function upd(dx,dy){var d=Math.hypot(dx,dy);if(d>R){dx*=R/d;dy*=R/d}knob.style.transform="translate("+dx+"px,"+dy+"px)";var x=dx/R,y=dy/R;set("up",y<-.3);set("down",y>.45);set("left",x<-.38);set("right",x>.38)}
    function rel(){pid=null;joy.classList.remove("on");upd(0,0)}
    function mv(e){var r=joy.getBoundingClientRect();upd(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))}
    joy.addEventListener("pointerdown",function(e){e.preventDefault();pid=e.pointerId;try{joy.setPointerCapture(pid)}catch(x){}joy.classList.add("on");seenJoy();mv(e)});
    joy.addEventListener("pointermove",function(e){if(e.pointerId===pid){e.preventDefault();mv(e)}});
    ["pointerup","pointercancel","lostpointercapture"].forEach(function(n){joy.addEventListener(n,function(e){if(pid!==null&&(e.pointerId===pid||n==="lostpointercapture"))rel()})});
    addEventListener("blur",rel);
    function seenJoy(){hint.classList.add("seen")}
    function mode(){var on=force||coarse.matches;document.body.classList.toggle("joyon",on);if(!on)rel()}
    mode();coarse.addEventListener&&coarse.addEventListener("change",mode)})();

  /* 3. short first-run hint; the full list moves behind "?" */
  var hm=$("#hintmoves"),help=mk("div",{id:"helppanel","class":"pop",role:"dialog","aria-label":"Controls"}),hx=mk("button",{"aria-label":"Close",text:"✕"});
  var h2=mk("h2",{text:"Controls"});h2.appendChild(hx);help.appendChild(h2);
  var dl=mk("dl");help.appendChild(dl);
  function line(t,html){dl.appendChild(mk("dt",{text:t}));var dd=mk("dd",{html:html});dl.appendChild(dd);return dd}
  line("Walk",'<span class="kb"><b>Arrow keys</b> or <b>W A S D</b></span><span class="tc">The <b>joystick</b>, bottom right: push up to walk, sideways to turn</span>');
  line("Camera",'<b>Drag</b> to look around · <span class="kb"><b>scroll</b></span><span class="tc"><b>pinch</b></span> to zoom<span class="kb"> · <b>C</b> front view</span>');
  var mv=line("Moves",'<span class="tc"><b>Run</b> and <b>Actions</b>, bottom left</span> · <b>Actions</b> opens the action menu (Skate, Golf, Smoke and the rest); pick Skate again there to stop skating');
  if(hm){var w=mk("span",{"class":"kb"});w.appendChild(hm);mv.insertBefore(w,mv.firstChild)}
  line("Skating",'<b>Deck</b> swaps the board · tricks appear in the bottom row while skating');
  line("Places",'The <b>Place</b> button, top left, switches between the lamp world, the Ranch and the Studio. On the Ranch, walk up to the studio doors and press <b>E</b> to go inside');
  line("Arcade",'Walk up to it, then <span class="kb">press <b>E</b></span><span class="tc">tap <b>Play arcade</b></span>');
  popover(null,help,false);
  function toggleHelp(e){e&&e.stopPropagation();var open=help.hidden;closeAll();help.hidden=!open}
  hbtn.addEventListener("click",toggleHelp);hx.addEventListener("click",function(){closeAll()});
  hint.innerHTML='<span class="kb"><b>Arrow keys</b> or <b>W A S D</b> to walk</span><span class="tc">Use the <b>joystick</b> to walk</span><br><b>Drag</b> to look around · <span class="kb"><b>scroll</b></span><span class="tc"><b>pinch</b></span> to zoom<br><b>?</b> for all controls';
  function seen(){hint.classList.add("seen")}
  document.querySelectorAll(".pad button").forEach(function(b){b.addEventListener("pointerdown",seen)});
  hbtn.addEventListener("click",seen);

  addEventListener("keydown",function(e){
    if(window.ARCADE_OPEN)return;
    if(e.code==="Escape")closeAll();
    else if(e.key==="?"){toggleHelp();seen()}
  });
})();
