/* OPEN STUDIO DOOR (user 2026-12-02: "open the door to the studio so you can see it when you are standing outside").
   Loaded after app.js. From the Ranch lawn, one panel of the studio's right-hand sliding door (the one you walk in
   through) now stands open and the real studio interior is seen through it. Nothing in the building model is cut or edited:
   - the interior group (STG, normally hidden outside) is shown behind the building's front wall, turned the same way it is
     when you are inside, so its door gap sits behind the real door;
   - a see-nothing "hole" (a depth-only panel, the same trick the studio windows use) sits just in front of the door panel.
     Draw order: interior first (-2), then the hole (-1), then the building (0), so the building is skipped inside the hole;
   - a dark sill / jambs / head frame the opening between the hole and the room.
   The interior is deeper than the real building, so it is only shown while the camera is on the lawn side in front of the
   studio (SHOW box below); from anywhere else the door looks closed, exactly as before.
   At night the room glows a little, as if the lights are on (the interior's materials get some emissive; undone on entering).
   app.js hooks: window.STD3 (a function returning the pieces), window.STDOORFRAME(camera, player) each frame while in the
   Ranch and not inside, window.STDOORIN() at the start of STIN (puts everything back the way STIN expects). */
(function(){
  var DOOR={x0:-3.72,x1:-2.72,y0:.27,y1:2.24,z:7.88};   /* the open panel, Ranch coordinates (left panel of the right-hand slider, seen from the lawn) */
  var SX=.94;                                           /* interior squeezed 6% sideways so its TV wall stays inside the building's plank end wall */
  var POSX=-3.71+SX*56.45,POSZ=8.15+(-52);               /* interior door centre (56.45,-52) lands behind the real door centre, 15 cm behind the front wall */
  var SHOW={x0:-13,x1:4,z0:-14,z1:7.7};                 /* camera must be in this box (lawn side, in front of the studio) */
  var kit=null,hid=[],mats=[],seen=null,tick=0,dead=false,lastF=-1;
  function setup(S){
    kit=new S.STG.constructor;var w=DOOR.x1-DOOR.x0,h=DOOR.y1-DOOR.y0,cx=(DOOR.x0+DOOR.x1)/2,zb=8.22,d=zb-DOOR.z;
    var hole=new S.Lt({color:0,fog:false});hole.colorWrite=false;
    var p=new S.je(new S.Yt(w,h,.01),hole);p.position.set(cx,(DOOR.y0+DOOR.y1)/2,DOOR.z);p.renderOrder=-1;kit.add(p);
    var wood=new S.Qn({color:2759700});
    [[cx,DOOR.y0/2,w+.1,DOOR.y0],[cx,DOOR.y1+.03,w+.1,.06],[DOOR.x0-.025,(DOOR.y0+DOOR.y1)/2,.05,h],[DOOR.x1+.025,(DOOR.y0+DOOR.y1)/2,.05,h]].forEach(function(q){
      var m=new S.je(new S.Yt(q[2],q[3],d),wood);m.position.set(q[0],q[1],DOOR.z+.02+d/2);m.renderOrder=-2;kit.add(m)});
    S.WBG.add(kit);seen=new Set;
  }
  function sweep(S){ /* things are added to the interior as models load, so this is repeated now and then */
    S.STG.traverse(function(o){
      if(!(o.isMesh||o.isSprite||o.isPoints||o.isLine))return;o.renderOrder=-2;var m=o.material;
      if(m&&S.STPANE.indexOf(m)>=0){if(o.visible){o.visible=false;hid.push(o)}return}
      if(m&&m.isMeshLambertMaterial&&!seen.has(m)){seen.add(m);mats.push([m,m.emissive.clone()])}});
    lastF=-1;
  }
  function glow(f){ /* f = 0 by day .. about .45 at night */
    if(Math.abs(f-lastF)<.01)return;lastF=f;
    mats.forEach(function(a){var m=a[0];if(a[1].r+a[1].g+a[1].b>0)return;
      if(f>0){if(m.map&&m.emissiveMap!==m.map){m.emissiveMap=m.map;m.needsUpdate=true}m.emissive.copy(m.color).multiplyScalar(f);m.emissive.g*=.9;m.emissive.b*=.72}else m.emissive.setRGB(0,0,0)});
  }
  window.STDOORIN=function(){
    try{var S=window.STD3&&window.STD3();if(!S||!kit)return;S.STG.scale.set(1,1,1);hid.forEach(function(o){o.visible=true});hid.length=0;
      mats.forEach(function(a){a[0].emissive.copy(a[1])});lastF=-1;tick=0;kit.visible=false}catch(e){}
  };
  window.STDOORFRAME=function(cam,player){
    if(dead)return;
    try{
      var S=window.STD3&&window.STD3();if(!S||!S.STX||!window.BY_STIN||S.INS)return;
      if(!kit)setup(S);
      var c=cam.position,show=c.x>SHOW.x0&&c.x<SHOW.x1&&c.z>SHOW.z0&&c.z<SHOW.z1&&S.STX.visible;
      kit.visible=show;S.STG.visible=show;if(!show)return;
      S.STG.rotation.y=Math.PI;S.STG.scale.set(SX,1,1);S.STG.position.set(POSX,0,POSZ);
      if(tick++%120===0)sweep(S);
      glow(.45*(1-(S.DAYD||0)));
    }catch(e){dead=true;try{window.STDOORIN()}catch(_){}window.console&&console.warn("studio door view switched off:",e)}
  };
})();
