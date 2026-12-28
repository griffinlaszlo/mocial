/* STUDIO DRUM GAME ("play as a member of the band", drums first). Loaded after app.js.
   Walk up to the drum throne in the Ranch studio, press E / tap the prompt: the camera sits you behind the kit and a
   note lane teaches the main groove of "Howl Like Monkey" (117 BPM), then you play it with the band's own drum stem.
   Keys: A = kick, S = snare, J = hi-hat (user's choice). Esc leaves.
   app.js gives two hooks: window.DRUM3 = {DK, At, je, ar, Yt, flat} (set in the drum-kit block) and a call to
   window.DRUMFRAME(camera, playerGroup, dt, inside) just before the scene is rendered each frame.
   Sounds: drums/kick.wav, snare.wav, hat.wav (one-shots cut from the user's drum stem), click.wav, and for the two
   with-the-band stages drums/howl_drums.mp3 (the drum stem) + drums/howl_band.mp3 (all the other stems summed). */
(function(){
  var LANES=[{k:"hat",code:"KeyJ",key:"J",name:"HI-HAT",c:"#f2c94c"},{k:"snare",code:"KeyS",key:"S",name:"SNARE",c:"#6ea8ff"},{k:"kick",code:"KeyA",key:"A",name:"KICK",c:"#ff5c9a"}];
  var LI={hat:0,snare:1,kick:2};
  /* The whole drum part, read off the user's drum stem bar by bar (song bar number: "kick,snare,hat", each a hex mask of
     the 16th-note slots that are hit, bit 0 = beat 1). Bar 1 is the stick count, the drums come in at bar 6 after a pickup
     snare at the end of bar 5, drop out for bars 78-82 and end in bar 90. Kicks and snares are measured; the hi-hat lane is
     "eighths or nothing" per bar; in the tom section (bars 34-45) tom hits are written as snare, with kick where they land together. */
  var CHART={5:"0,4000,0",6:"141,1010,5555",7:"141,1010,5555",8:"141,1010,5555",9:"141,4410,5555",10:"141,1010,5555",11:"141,1010,5555",12:"141,1010,5555",13:"141,5410,5555",14:"141,1010,5555",15:"141,1010,5555",16:"141,1010,5555",17:"541,1410,5555",18:"4445,1010,5555",19:"4444,1010,5555",20:"4444,1010,5555",21:"444,5010,5555",22:"4445,1010,5555",23:"444,1010,5555",24:"4445,1010,5555",25:"44,5410,5555",26:"4545,1050,5555",27:"4505,1050,5555",28:"4505,1050,5555",29:"4505,1050,5555",30:"4545,1050,5555",31:"4505,1050,5555",32:"4505,1050,5555",33:"144,1c10,5555",34:"441,9410,0",35:"441,1451,0",36:"441,1451,0",37:"441,5411,0",38:"441,1451,0",39:"441,1451,0",40:"441,1410,0",41:"441,5451,0",42:"141,1110,0",43:"4141,1151,0",44:"4141,1111,0",45:"141,4511,0",46:"141,1011,0",47:"141,1010,0",48:"141,1010,0",49:"141,4410,0",50:"4541,1010,0",51:"4545,1010,0",52:"4545,1010,0",53:"4445,1110,0",54:"4445,1010,0",55:"4444,1010,5555",56:"4445,1010,5555",57:"4444,1410,5555",58:"4444,1010,5555",59:"4444,1010,5555",60:"4445,1010,5555",61:"4444,c10,5555",62:"4505,1050,5555",63:"4505,1050,5555",64:"4505,1050,5555",65:"4505,5050,5555",66:"4505,1050,5555",67:"4505,1050,5555",68:"4545,50,5555",69:"4514,14c1,5555",70:"4445,1100,5555",71:"4545,1111,5555",72:"4445,1111,5555",73:"4445,3111,5555",74:"4445,1111,5555",75:"4445,1111,5555",76:"4445,1111,5555",77:"5541,5411,5555",78:"0,0,0",79:"0,0,0",80:"0,0,0",81:"0,0,0",82:"0,0,0",83:"4501,1050,5555",84:"4505,1050,5555",85:"501,1050,5555",86:"1145,2c10,5555",87:"505,1050,5555",88:"4505,1050,5555",89:"4505,1050,5555",90:"45,5511,5555"};
  function chart(b){var c=(CHART[b]||"0,0,0").split(","),o={},k=["kick","snare","hat"];for(var i=0;i<3;i++){var m=parseInt(c[i],16),a=[];for(var q=0;q<16;q++)if(m>>q&1)a.push(q);o[k[i]]=a}return o}
  /* Three difficulty levels (user's choice, replacing the earlier lesson steps). Each one is the whole song with the band,
     from the stick count in bar 1; they differ in which charted hits you have to play and how tight the timing is:
     Easy = kick and snare hits that land on a beat; Medium = every kick and snare; Expert = every kick, snare and hi-hat.
     ok / perf = timing windows in seconds either side of the note. */
  function onBeat(q){return q%4===0}
  var SONG={bpm:117,record:1,from:1,lead:5,play:85};
  function level(o){for(var k in SONG)o[k]=SONG[k];return o}
  var STAGES=[
    level({name:"Easy",lanes:["kick","snare"],only:onBeat,ok:.16,perf:.075,blurb:"Kick and snare on the beat",hint:"Easy: just the kicks and snares that land on the beat. Stick count, four bars of bass and vocal, then you\u2019re in."}),
    level({name:"Medium",lanes:["kick","snare"],ok:.13,perf:.055,blurb:"Every kick and snare",hint:"Medium: every kick and snare, off-beats and fills included. No hi-hat."}),
    level({name:"Expert",lanes:["kick","snare","hat"],ok:.11,perf:.045,blurb:"Kick, snare and hi-hat",hint:"Expert: the full part, kick, snare and hi-hat, with tighter timing."})
  ];
  /* drums/howl_band.mp3 (every stem except drums, summed) and drums/howl_drums.mp3 (the drum stem) share one clock:
     both start SONG_PRE seconds before bar 1 of the song. DRUM_FIRST = where the first stick click sits in the drum file. */
  /* how loud your own one-shot hits play, measured so each matches the same drum in howl_drums.mp3 (user: "match the levels to the levels they are while the game is playing") */
  var LEVEL={kick:.35,snare:.32,hat:.22};
  var SONG_PRE=.25,DRUM_FIRST=.2493,BAR117=60/117*4;

  var css=document.createElement("style");
  css.textContent=
  "#drgo{position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:40;font:700 15px ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#17131f;background:#e6e04a;border:3px solid #17131f;border-radius:10px;padding:12px 18px;box-shadow:0 4px 0 #17131f;cursor:pointer}"+
  "#drgo[hidden],#drov[hidden],#drov [hidden]{display:none!important}"+
  "body.drumming .top,body.drumming .moves,body.drumming .pad,body.drumming #hint,body.drumming #joy,body.drumming #actpanel,body.drumming #actwheel,body.drumming #helpbtn,body.drumming #helppanel,body.drumming #charbtn,body.drumming #deckpick,body.drumming #arcgo{display:none!important}"+
  "#drov{position:fixed;inset:0;z-index:50;pointer-events:none;font:13px/1.35 ui-monospace,'SF Mono',Menlo,Consolas,monospace;color:#f1ecf9;-webkit-user-select:none;user-select:none}"+
  "#drov button{pointer-events:auto;font:700 12px ui-monospace,Menlo,monospace;color:#f1ecf9;background:rgba(34,28,46,.86);border:1px solid #4a3f66;border-radius:6px;padding:7px 11px;cursor:pointer;touch-action:manipulation}"+
  "#drov button:hover{border-color:#e6e04a}"+
  "#drhead{position:absolute;left:14px;top:14px;max-width:min(430px,calc(100vw - 130px))}"+
  "#drtitle{display:inline-block;font:800 22px/1 ui-monospace,Menlo,monospace;letter-spacing:.04em;color:#17131f;background:#e6e04a;padding:6px 9px 5px;border-radius:4px}"+
  "#drsub{margin:6px 0 9px 2px;color:#d9d2ea;text-shadow:0 1px 3px #000}"+
  "#drstages{display:flex;flex-wrap:wrap;gap:6px}"+
  "#drstages button{padding:5px 9px;font-weight:600;color:#b3abc7}#drstages button[aria-current=true]{background:#f1ecf9;color:#17131f;border-color:#f1ecf9}#drstages button.done::after{content:' \\2713';color:#7fe0a0}"+
  "#drphase{margin-top:12px;font:800 30px/1 ui-monospace,Menlo,monospace;letter-spacing:.03em;text-shadow:0 2px 0 #17131f,0 0 18px rgba(0,0,0,.7)}"+
  "#drx{position:absolute;right:14px;top:14px}"+
  "#drcount{position:absolute;right:22px;top:58px;font:800 96px/1 ui-monospace,Menlo,monospace;color:#f1ecf9;opacity:.92;text-shadow:0 3px 0 #17131f,0 0 30px rgba(0,0,0,.6)}"+
  "#drbot{position:absolute;left:0;right:0;bottom:0;padding:26px 16px max(12px,env(safe-area-inset-bottom));background:linear-gradient(to top,rgba(14,11,20,.96) 62%,rgba(14,11,20,0))}"+
  "#drinfo{display:flex;justify-content:space-between;align-items:baseline;gap:12px;max-width:980px;margin:0 auto 2px;color:#b3abc7}#drinfo b{color:#f1ecf9}"+
  "#drlane{display:block;width:100%;max-width:980px;height:150px;margin:0 auto}"+
  "#drhint{max-width:980px;margin:4px auto 0;min-height:18px;color:#d9d2ea}"+
  "#drpads{display:none;max-width:980px;margin:10px auto 0;gap:10px}#drpads button{flex:1;padding:20px 0;font-size:15px;border-width:2px;border-radius:12px;color:#17131f}"+
  "@media (pointer:coarse){#drpads{display:flex}#drlane{height:120px}#drphase{font-size:22px}#drcount{font-size:64px}}"+
  "@media (max-width:560px){#drx span{display:none}#drtitle{font-size:17px}#drsub{display:none}#drstages{margin-top:8px}#drstages button{padding:4px 7px;font-size:11px}#drcount{top:118px;right:16px}#drhead{max-width:calc(100vw - 110px)}}"+
  "#drcard{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);pointer-events:auto;background:rgba(34,28,46,.94);border:1px solid #4a3f66;border-radius:12px;padding:20px 24px;text-align:center;min-width:270px;max-width:88vw;box-shadow:0 12px 40px rgba(0,0,0,.5)}"+
  "#drcard h2{margin:0 0 6px;font:800 26px/1.1 ui-monospace,Menlo,monospace;color:#e6e04a}#drcard p{margin:4px 0 12px;color:#d9d2ea}#drcard .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}"+
  "#drcard button.go{background:#e6e04a;color:#17131f;border-color:#e6e04a;font-size:14px;padding:10px 16px}"+
  "#drkeys{display:flex;gap:14px;justify-content:center;margin:0 0 14px}#drkeys span{display:flex;flex-direction:column;align-items:center;gap:4px;color:#b3abc7;font-size:11px}#drkeys kbd,.drbadge{display:inline-block;min-width:26px;padding:4px 7px;border-radius:6px;border:2px solid #17131f;font:800 14px ui-monospace,Menlo,monospace;color:#17131f;text-align:center;box-shadow:0 2px 0 #17131f}"+
  ".drbadge{position:absolute;transform:translate(-50%,-50%);transition:transform .08s}.drbadge.on{transform:translate(-50%,-50%) scale(1.35)}";
  document.head.appendChild(css);

  var go=document.createElement("button");go.id="drgo";go.hidden=true;go.textContent="▶ PLAY DRUMS  [E]";
  var ov=document.createElement("div");ov.id="drov";ov.hidden=true;
  ov.innerHTML='<div id="drhead"><div id="drtitle">HOWL LIKE MONKEY</div><div id="drsub">Warm Leche · play drums with the band</div><div id="drstages"></div><div id="drphase"></div></div>'+
    '<button id="drx">✕ Leave<span> drums [Esc]</span></button><div id="drcount"></div>'+
    '<div id="drcard"></div>'+
    '<div id="drbot"><div id="drinfo"><span id="drbpm"></span><span id="drscore"></span></div><canvas id="drlane"></canvas><div id="drhint"></div><div id="drpads"></div></div>';
  var $=function(id){return ov.querySelector("#"+id)};
  var badges=[];
  function mount(){
    document.body.appendChild(go);document.body.appendChild(ov);
    go.addEventListener("click",function(){enter();go.blur()});
    $("drx").addEventListener("click",leave);
    STAGES.forEach(function(s,i){var b=document.createElement("button");b.textContent=s.name;b.addEventListener("click",function(){b.blur();startStage(i)});$("drstages").appendChild(b)});
    LANES.slice().reverse().forEach(function(L){var b=document.createElement("button");b.textContent=L.name;b.style.background=L.c;b.addEventListener("pointerdown",function(e){e.preventDefault();hit(L.k)});$("drpads").appendChild(b)});
    LANES.forEach(function(L){var d=document.createElement("div");d.className="drbadge";d.textContent=L.key;d.style.background=L.c;ov.appendChild(d);badges.push(d)});
  }

  /* ---------- audio ---------- */
  var AC=null,BUF={},master=null,stemGain=null,stemSrc=null,stemOff=0,loaded=false;
  function audio(){
    if(AC){AC.state==="suspended"&&AC.resume();return}
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    AC=new C();master=AC.createGain();master.gain.value=.9;master.connect(AC.destination);
    stemGain=AC.createGain();stemGain.connect(master);bandGain=AC.createGain();bandGain.connect(master);
    var names={kick:"drums/kick.wav",snare:"drums/snare.wav",hat:"drums/hat.wav",click:"drums/click.wav"},n=0,tot=0;
    Object.keys(names).forEach(function(k){tot++;fetch(names[k]).then(function(r){return r.arrayBuffer()}).then(function(a){return new Promise(function(ok,no){AC.decodeAudioData(a,ok,no)})}).then(function(b){BUF[k]=b;
      if(++n===tot){loaded=true;card()}}).catch(function(){if(++n===tot){loaded=true;card()}})});
  }
  function lat(){return AC?(AC.outputLatency||AC.baseLatency||0):0}
  function now(){return AC?AC.currentTime-lat():0}
  function shot(k,when,g){if(!AC||!BUF[k])return;var s=AC.createBufferSource(),v=AC.createGain();s.buffer=BUF[k];v.gain.value=g==null?1:g;s.connect(v);v.connect(master);s.start(when||0)}
  function stopStem(){[stemSrc,bandSrc].forEach(function(s){if(s){try{s.stop()}catch(_){}}});stemSrc=bandSrc=null}
  /* the two long song files are only fetched and decoded the first time a with-the-band stage starts */
  var songState=0,songWait=null,bandSrc=null,bandGain=null;
  function loadSong(cb){
    if(songState===2){cb();return}songWait=cb;if(songState===1)return;songState=1;
    var got=0;[["band","drums/howl_band.mp3"],["drums","drums/howl_drums.mp3"]].forEach(function(f){fetch(f[1]).then(function(r){return r.arrayBuffer()}).then(function(a){return new Promise(function(ok,no){AC.decodeAudioData(a,ok,no)})}).then(function(b){BUF[f[0]]=b;
      if(f[0]==="drums"){/* mp3 decoders may add a few ms of padding: find the first real sound and line it up */var d=b.getChannelData(0),i=0;while(i<d.length&&Math.abs(d[i])<.02)i++;stemOff=Math.max(-.08,Math.min(.08,i/b.sampleRate-DRUM_FIRST))}
      if(++got===2){songState=2;var w=songWait;songWait=null;w&&on&&w()}}).catch(function(){songState=0;on&&card("<h2>Couldn\u2019t load the song</h2><p>Check the connection and try again.</p><div class='row'><button class='go' data-a='again'>Try again [Enter]</button></div>")})});
  }

  /* ---------- stage timeline ---------- */
  var on=false,stage=-1,ST=null,done=[],freeMsg="";
  function build(i){
    var s=STAGES[i],beat=60/s.bpm,s16=beat/4,bar=beat*4,t=0,segs=[],notes=[],clicks=[];
    function seg(type,bars,label){segs.push({type:type,t0:t,t1:t+bars*bar,label:label});t+=bars*bar}
    /* stage time 0 = the start of song bar s.from; the last lead-in bar is the count */
    if(s.lead>1)seg("listen",s.lead-1,"LISTEN");seg("count",1,"YOUR TURN");seg("play",s.play,"PLAY");
      var b0=s.from+s.lead-1,b1=s.from+s.lead+s.play+(s.tail||0);
      for(var b=b0;b<b1;b++){var P=chart(b),last=s.tail&&b===b1-1;s.lanes.forEach(function(l){P[l].forEach(function(q){if(last&&(q>0||l!=="kick"))return;if(s.only&&!s.only(q))return;notes.push({t:((b-s.from)*16+q)*s16,lane:l,mode:"play",j:null,fx:0,sch:0})})})}
      notes.sort(function(a,b){return a.t-b.t});
      return {s:s,i:i,beat:beat,bar:bar,segs:segs,notes:notes,clicks:[],end:t+(s.tail?beat*2:bar*2),t0:0,streak:0,best:0,miss2:0,over:false}
  }
  function startStage(i){
    if(!AC||!loaded)return;stopStem();
    if(STAGES[i].record&&songState!==2){stage=i;ST=null;card("<h2>Loading the band\u2026</h2><p>Bass, guitars, Rhodes, vocals and the rest.</p>");loadSong(function(){startStage(i)});return}
    stage=i;ST=build(i);ST.t0=AC.currentTime+.4;
    if(ST.s.record){var off=(ST.s.from-1)*BAR117+SONG_PRE+stemOff-.03,w0=ST.t0-.03,fade=ST.s.tail?ST.t0+ST.end-.5:0;
      [[BUF.drums,stemGain],[BUF.band,bandGain]].forEach(function(p,k){var src=AC.createBufferSource();src.buffer=p[0];src.connect(p[1]);p[1].gain.cancelScheduledValues(0);p[1].gain.setValueAtTime(1,AC.currentTime);
        if(fade&&k===1)p[1].gain.setValueAtTime(1,fade),p[1].gain.linearRampToValueAtTime(0,fade+.5);src.start(w0,Math.max(0,off));k?bandSrc=src:stemSrc=src})}
    $("drcard").hidden=true;$("drhint").textContent=ST.s.hint;$("drbpm").innerHTML="<b>"+ST.s.bpm+"</b> BPM";
    [].forEach.call($("drstages").children,function(b,k){b.setAttribute("aria-current",k===i?"true":"false");b.className=done[k]?"done":""});
    score();
  }
  function score(){if(!ST){$("drscore").textContent="";return}var n=0,p=0,g=0,m=0;ST.notes.forEach(function(x){if(x.mode!=="play")return;n++;x.j==="p"?p++:x.j==="g"?g++:x.j==="m"&&m++});
    ST.acc=n?(p+.7*g)/n:0;ST.cnt=[p,g,m,n];$("drscore").innerHTML=(p+g+m?"<b>"+Math.round((p+.7*g)/(p+g+m)*100)+"%</b> · ":"")+"streak <b>"+ST.streak+"</b>"}
  function sched(){
    if(!on||!ST||ST.over)return;var a=AC.currentTime+.14;
    ST.clicks.forEach(function(c){if(!c.sch&&c.g&&ST.t0+c.t<a){c.sch=1;shot("click",ST.t0+c.t,c.g)}});
    ST.notes.forEach(function(x){if(x.mode==="demo"&&!x.sch&&ST.t0+x.t<a){x.sch=1;shot(x.lane,ST.t0+x.t,x.lane==="hat"?.8:1)}});
  }
  setInterval(sched,25);
  function finish(){
    ST.over=true;stopStem();score();var c=ST.cnt,i=ST.i,last=i===STAGES.length-1,pc=Math.round(ST.acc*100);done[i]=true;
    [].forEach.call($("drstages").children,function(b,k){b.className=done[k]?"done":""});
    card("<h2>"+ST.s.name+" \u00b7 "+pc+"%</h2><p>"+c[0]+" perfect \u00b7 "+c[1]+" good \u00b7 "+(c[3]-c[0]-c[1])+" missed</p><div class='row'>"+
      (last?"<button class='go' data-a='again'>Play it again [Enter]</button>":"<button class='go' data-a='next'>Next: "+STAGES[i+1].name+" [Enter]</button><button data-a='again'>Play "+ST.s.name+" again</button>")+"</div>");
  }
  function card(html){
    var c=$("drcard");
    if(html==null){if(ST&&!ST.over)return;if(ST&&ST.over)return;
      html="<h2>Sit in on drums</h2><p>Play Howl Like Monkey with the band. Pick a level.</p><div id='drkeys'>"+LANES.slice().reverse().map(function(L){return "<span><kbd style='background:"+L.c+"'>"+L.key+"</kbd>"+L.name.toLowerCase()+"</span>"}).join("")+"</div><div class='row'>"+(loaded?STAGES.map(function(L,k){return "<button"+(k===Math.max(0,stage)?" class='go'":"")+" data-a='lv"+k+"' title='"+L.blurb+"'>"+L.name+(k===Math.max(0,stage)?" [Enter]":"")+"</button>"}).join("")+"</div><p style='margin:12px 0 0;font-size:12px;color:#b3abc7'>"+STAGES.map(function(L){return "<b style=\"color:#f1ecf9\">"+L.name+"</b> "+L.blurb.toLowerCase()}).join("<br>")+"</p><div class='row' hidden>":"<button disabled>Loading the drums…</button>")+"</div>"}
    c.innerHTML=html;c.hidden=false;
    [].forEach.call(c.querySelectorAll("button[data-a]"),function(b){b.addEventListener("click",function(){act(b.dataset.a)})});
  }
  function act(a){if(a.slice(0,2)==="lv"){startStage(+a.slice(2));return}if(a==="again"&&stage>=0&&!ST){startStage(stage);return}if(a==="start")startStage(0);else if(a==="again")startStage(stage<0?0:stage);else if(a==="next")startStage(Math.min(STAGES.length-1,stage+1))}
  function enterKey(){var b=$("drcard").hidden?null:$("drcard").querySelector("button.go");b&&act(b.dataset.a)}

  /* ---------- hits ---------- */
  var flashT={hat:-9,snare:-9,kick:-9},judgeFx=[];
  function hit(lane,auto){
    audio();var tn=now();flashT[lane]=performance.now()/1e3;var bd=badges[LI[lane]];bd.classList.add("on");setTimeout(function(){bd.classList.remove("on")},90);
    if(auto)return;
    /* your own hits sound whenever the song is not asking for notes: before a level is picked, during the lead-in
       (stick count and the bars before the drums come in) and after the song; once the part starts, the drum stem is your sound */
    var rec=ST&&!ST.over&&ST.s.record&&!(ST.notes.length&&tn-ST.t0<ST.notes[0].t-ST.s.ok-.03);
    if(!rec)shot(lane,0,LEVEL[lane]);
    if(!ST||ST.over)return;
    var tp=tn-ST.t0,best=null,bd2=1e9;
    ST.notes.forEach(function(x){if(x.mode!=="play"||x.lane!==lane||x.j)return;var d=Math.abs(x.t-tp);if(d<bd2){bd2=d;best=x}});
    if(best&&bd2<=ST.s.ok){best.j=bd2<=ST.s.perf?"p":"g";best.jt=performance.now()/1e3;ST.streak++;ST.miss2=0;if(rec)stemGain.gain.setTargetAtTime(1,AC.currentTime,.012);
      judgeFx.push({lane:lane,t:performance.now()/1e3,txt:best.j==="p"?"PERFECT":"GOOD"});score()}
  }
  function misses(tp){
    var ch=false;ST.notes.forEach(function(x){if(x.mode==="play"&&!x.j&&tp>x.t+ST.s.ok){x.j="m";ST.streak=0;ST.miss2++;ch=true;
      if(ST.s.record&&ST.miss2>=2)stemGain.gain.setTargetAtTime(.08,AC.currentTime,.03)}});
    ch&&score();
  }

  /* ---------- enter / leave ---------- */
  var near=false,camK=0,fov0=50,cam0=null,ply=null,lastCam=null;
  function enter(){if(on||!window.DRUM3)return;on=true;window.DRUM_OPEN=true;go.hidden=true;ov.hidden=false;document.body.classList.add("drumming");window.dispatchEvent(new Event("blur"));
    camK=0;stage=-1;ST=null;audio();card();$("drhint").textContent="Free play: hit the keys any time.";$("drbpm").textContent="";$("drphase").textContent="";$("drcount").textContent="";score();build3()}
  function leave(){if(!on)return;on=false;window.DRUM_OPEN=false;stopStem();ST=null;ov.hidden=true;document.body.classList.remove("drumming");go.hidden=!near;
    if(lastCam){lastCam.fov=fov0;lastCam.updateProjectionMatrix()}if(ply)ply.visible=true;if(G3)G3.root.visible=false}
  window.addEventListener("keydown",function(e){
    if(on){
      if(e.code==="Escape")leave();
      else if(e.code==="Enter"||e.code==="Space"){if(!e.repeat)enterKey()}
      else if(!e.repeat&&!e.metaKey&&!e.ctrlKey)for(var i=0;i<3;i++)if(LANES[i].code===e.code)hit(LANES[i].k);
      if(!e.metaKey&&!e.ctrlKey){e.preventDefault();e.stopPropagation()}return}
    if(near&&e.code==="KeyE"&&!e.repeat&&!window.ARCADE_OPEN){enter();e.preventDefault();e.stopPropagation()}
  },true);
  window.addEventListener("keyup",function(e){if(on)e.stopPropagation()},true);

  /* ---------- 3D: sticks and hit lights on the real kit ---------- */
  var G3=null,V=null;
  var EYE=[0,1.45,-1.12],LOOK=[.14,.42,.3],LOOKP=[.3,.3,.2];           /* kit-local: just behind and above the throne, looking over the kit into the room */
  var SPOT={hat:[.82,.9,-.24],snare:[.42,.715,-.24],kick:[0,.33,-.115]};
  function build3(){
    var D=window.DRUM3;if(G3){G3.root.visible=true;return}
    V=D.DK.position.constructor;var root=new D.At;D.DK.add(root);G3={root:root,light:{},sticks:[]};
    function glow(c,r,p,rx){var m=D.flat(c);m.transparent=true;m.opacity=0;m.depthWrite=false;m.emissive&&m.emissive.set(c);var o=new D.je(new D.ar(r,r,.004,24),m);o.position.set(p[0],p[1],p[2]);o.rotation.x=rx||0;o.renderOrder=4;root.add(o);return o}
    G3.light.hat=glow(15911244,.175,[.82,.905,-.24]);G3.light.snare=glow(7252223,.172,[.42,.722,-.24]);G3.light.kick=glow(16735386,.25,[0,.33,-.118],Math.PI/2);
    function stick(hand,target,lane){var g=new D.At,m=new D.je(new D.ar(.0055,.008,.42,8),D.flat(14203018));m.position.y=.13;m.renderOrder=3;g.add(m);g.position.set(hand[0],hand[1],hand[2]);root.add(g);G3.sticks.push({g:g,hand:new V(hand[0],hand[1],hand[2]),target:new V(target[0],target[1],target[2]),lane:lane})}
    stick([.3,.83,-.56],[.41,.725,-.29],"snare");stick([.5,.99,-.52],[.73,.915,-.3],"hat");
    /* the top hi-hat cymbal, found by where app.js put it, so it can dip when it is hit */
    G3.hats=D.DK.children.filter(function(o){return o.isMesh&&Math.abs(o.position.x-.82)<.01&&Math.abs(o.position.z+.24)<.01&&o.position.y>.8&&o.position.y<.87});
    G3.hatY=G3.hats.map(function(o){return o.position.y});
  }
  var up=null,dir=null,tv=null;
  function anim3(){
    if(!G3)return;if(!up){up=new V(0,1,0);dir=new V;tv=new V}
    var t=performance.now()/1e3;
    for(var k in G3.light){var a=t-flashT[k];G3.light[k].material.opacity=a<.25?.85*(1-a/.25):0}
    G3.sticks.forEach(function(s){var a=t-flashT[s.lane],h=a<.03?.13*(1-a/.03):a<.2?.13*((a-.03)/.17):.13;tv.copy(s.target);tv.y+=h;dir.copy(tv).sub(s.hand).normalize();s.g.quaternion.setFromUnitVectors(up,dir)});
    var ah=t-flashT.hat;G3.hats.forEach(function(o,i){o.position.y=G3.hatY[i]-(ah<.12?.008*(1-ah/.12):0)});
  }

  /* called by app.js every frame, right before the scene is drawn */
  var ev=null,lv=null,pv=null;
  window.DRUMFRAME=function(cam,player,dt,inside){
    var D=window.DRUM3;if(!D)return;if(!ev){var VV=D.DK.position.constructor;ev=new VV;lv=new VV;pv=new VV}
    lastCam=cam;ply=player;
    if(!on){D.DK.updateWorldMatrix(true,false);pv.set(0,0,-.62).applyMatrix4(D.DK.matrixWorld);var n=!!inside&&Math.hypot(player.position.x-pv.x,player.position.z-pv.z)<1.25;if(n!==near){near=n;go.hidden=!n}fov0=cam.fov;return}
    if(!inside){leave();return}
    player.visible=false;D.DK.updateWorldMatrix(true,false);
    var port=innerHeight>innerWidth,e=port?[.1,1.8,-1.3]:EYE,lk=port?LOOKP:LOOK;
    ev.set(e[0],e[1],e[2]).applyMatrix4(D.DK.matrixWorld);lv.set(lk[0],lk[1],lk[2]).applyMatrix4(D.DK.matrixWorld);
    camK=Math.min(1,camK+dt/.7);var k=camK*camK*(3-2*camK);
    cam.position.lerp(ev,k);if(k<1){pv.copy(lv);cam.lookAt(pv)}else cam.lookAt(lv);
    var f=port?92:58;if(cam.fov!==f){cam.fov=fov0+(f-fov0)*k;if(k>=1)cam.fov=f;cam.updateProjectionMatrix()}
    cam.updateMatrixWorld(true);
    anim3();
    /* key badges ride on the drums */
    for(var i=0;i<3;i++){var s=SPOT[LANES[i].k];pv.set(s[0],s[1]+(i===2?.0:.1),s[2]).applyMatrix4(D.DK.matrixWorld).project(cam);var b=badges[i];b.style.left=((pv.x+1)/2*innerWidth)+"px";b.style.top=((1-pv.y)/2*innerHeight)+"px";b.style.opacity=pv.z<1&&k>.9?1:0}
    hud();
  };

  /* ---------- note lane ---------- */
  function hud(){
    var cv=$("drlane"),r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);
    if(!W||!H)return;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    var g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);W/=dpr;H/=dpr;g.clearRect(0,0,W,H);
    var top=22,lh=(H-top-6)/3,hx=Math.max(64,W*.16),tnow=performance.now()/1e3;
    function ly(i){return top+lh*(i+.5)}
    g.font="700 10px ui-monospace,Menlo,monospace";g.textBaseline="middle";
    for(var i=0;i<3;i++){var L=LANES[i],act=!ST||ST.s.lanes.indexOf(L.k)>=0;g.globalAlpha=act?1:.3;g.strokeStyle=L.c;g.lineWidth=1;g.beginPath();g.moveTo(0,ly(i));g.lineTo(W,ly(i));g.stroke();
      var fl=tnow-flashT[L.k];if(fl<.18){g.globalAlpha=.9*(1-fl/.18);g.fillStyle=L.c;g.beginPath();g.arc(hx,ly(i),15+fl*60,0,7);g.fill()}
      g.globalAlpha=act?1:.35;g.fillStyle=L.c;g.textAlign="left";g.fillText(L.key,6,ly(i)-9)}
    g.globalAlpha=1;g.strokeStyle="#f1ecf9";g.lineWidth=2;g.beginPath();g.moveTo(hx,top-4);g.lineTo(hx,H-2);g.stroke();
    if(!ST){$("drphase").textContent="";$("drcount").textContent="";return}
    var tp=now()-ST.t0,pps=(W-hx)/(ST.beat*8);
    if(!ST.over){misses(tp);if(tp>ST.end)finish()}
    function X(t){return hx+(t-tp)*pps}
    /* beats, bars, phase labels */
    g.textAlign="center";
    ST.segs.forEach(function(s){var n=0;for(var t=s.t0;t<s.t1-1e-6;t+=ST.beat,n++){var x=X(t);if(x<-20||x>W+20)continue;var b=n%4;g.globalAlpha=b?.35:.8;g.strokeStyle="#b3abc7";g.lineWidth=1;g.beginPath();g.moveTo(x,top-2);g.lineTo(x,b?top+4:H-2);g.stroke();
        g.fillStyle=s.type==="count"?"#e6e04a":"#b3abc7";g.globalAlpha=.9;g.fillText(b===0&&s.type!=="count"?(s.type==="play"?"BAR "+(n/4+1):s.label):String(b+1),x+(b?0:0),8)}});
    /* notes */
    ST.notes.forEach(function(x){var px=X(x.t);if(px<-30||px>W+30)return;var i=LI[x.lane],y=ly(i),c=LANES[i].c,demo=x.mode==="demo";
      if(demo&&!x.fx&&tp>=x.t){x.fx=1;hit(x.lane,1)}
      var a=1,sc=1;if(x.j==="p"||x.j==="g"){var d=tnow-x.jt;if(d>.25)return;a=1-d/.25;sc=1+d*4}else if(x.j==="m")a=.25;else if(px<hx)a=demo?Math.max(0,1-(hx-px)/40):.6;
      g.globalAlpha=a;glyph(g,x.lane,px,y,sc*(lh<34?.8:1),x.j==="m"?"#8a8499":c,demo)});
    g.globalAlpha=1;
    /* judgement words by the hit line */
    judgeFx=judgeFx.filter(function(j){var d=tnow-j.t;if(d>.45)return false;g.globalAlpha=1-d/.45;g.fillStyle=j.txt==="PERFECT"?"#e6e04a":"#f1ecf9";g.textAlign="left";g.fillText(j.txt,hx+22,ly(LI[j.lane])-12-d*14);return true});
    g.globalAlpha=1;
    /* phase + countdown */
    var seg=null;ST.segs.forEach(function(s){if(tp>=s.t0&&tp<s.t1)seg=s});
    $("drphase").textContent=ST.over?"":seg?seg.label:tp<0?ST.segs[0].label:"";
    $("drcount").textContent=seg&&seg.type==="count"?String(4-Math.floor((tp-seg.t0)/ST.beat+1e-6)):"";
  }
  function glyph(g,lane,x,y,s,c,hollow){
    g.fillStyle=c;g.strokeStyle=c;g.lineWidth=2.2;
    if(lane==="kick"){g.beginPath();g.arc(x,y,9*s,0,7);hollow?g.stroke():g.fill();if(!hollow){g.fillStyle="#17131f";g.beginPath();g.arc(x,y,3*s,0,7);g.fill()}}
    else if(lane==="snare"){var w=20*s,h=13*s;g.beginPath();g.roundRect?g.roundRect(x-w/2,y-h/2,w,h,4*s):g.rect(x-w/2,y-h/2,w,h);hollow?g.stroke():g.fill()}
    else{g.beginPath();g.moveTo(x-10*s,y-4*s);g.lineTo(x+10*s,y-4*s);g.lineTo(x+3*s,y+1*s);g.lineTo(x-3*s,y+1*s);g.closePath();hollow?g.stroke():g.fill();g.beginPath();g.moveTo(x,y+1*s);g.lineTo(x,y+9*s);g.stroke()}
  }
  window.DRUMS={enter:enter,leave:leave,start:startStage,_dbg:function(){return {ST:ST,now:now}},state:function(){return {on:on,stage:stage,near:near,loaded:loaded,acc:ST&&ST.acc,cnt:ST&&ST.cnt,over:ST&&ST.over,stemOff:stemOff,song:songState,notes:ST&&ST.notes.length}}};
  document.body?mount():document.addEventListener("DOMContentLoaded",mount);
})();
