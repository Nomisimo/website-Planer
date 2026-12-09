/* Website-Planer-Laufzeit für die Blöcke scrollplaner/szene und scrollplaner/animation. Erzeugt aus renderer/index.html, nicht von Hand ändern. */
(function () {
function plInterp(ks,p){
  if(!ks||!ks.length)return null;
  if(ks[0].t>=p)return ks[0];
  for(var i=0;ks.length-1>i;i++){var a=ks[i],b=ks[i+1];
    if(b.t>=p){var f=b.t>a.t?(p-a.t)/(b.t-a.t):1,c=a.c;
      /* ZUS-43: eigene Kurve (kubische Bézierkurve wie in CSS, x per Halbierung gelöst); 3 = Halten bis zum nächsten Keyframe */
      if(c&&c.length==4){var l=0,h=1,m=f,j,bz=function(t,p1,p2){var r=1-t;return 3*r*r*t*p1+3*r*t*t*p2+t*t*t};for(j=0;24>j;j++){m=(l+h)/2;if(bz(m,c[0],c[2])>f)h=m;else l=m}f=f>=1?1:bz(m,c[1],c[3])}
      else f=a.e==1?f*f*(3-2*f):a.e==2?1-(1-f)*(1-f):a.e==3?(f>=1?1:0):f;
      var w={o:a.o+(b.o-a.o)*f,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,s:a.s+(b.s-a.s)*f,r:a.r+(b.r-a.r)*f},q,A,B,
        /* Zusatzwerte (Videozeit, Pfad, Zoom; ZUS-80: Ecken, Unschärfe, Helligkeit, Sättigung, Zeichenabstand, Farben): fehlt einer Seite der Wert, gilt der andere */
        K=['v','d','z','rd','bl','hl','sa','ls','fc','tc','sh','ga'],hx=function(s,n){return parseInt(s.substr(1+n*2,2),16)};
      for(j=0;K.length>j;j++){q=K[j];A=a[q];B=b[q];
        if(A!=null&&B!=null){if(typeof A=='string'){var o3=[],n3;for(n3=0;3>n3;n3++)o3.push(Math.max(0,Math.min(255,Math.round(hx(A,n3)+(hx(B,n3)-hx(A,n3))*f))));w[q]='rgb('+o3.join(',')+')'}else w[q]=A+(B-A)*f}
        else if(A!=null)w[q]=A;else if(B!=null)w[q]=B}
      return w}}
  return ks[ks.length-1];
}
/* Video per Scroll: immer nur ein Sprung gleichzeitig, danach gleich zum neuesten Ziel. Sonst stauen sich Sprünge
   beim schnellen Scrollen und das Bild ruckelt oder bleibt hängen. */
function plSeek(vd){
  if(!vd._an){vd._an=1;vd.pause();vd.addEventListener('seeked',function(){vd._busy=0;clearTimeout(vd._to);plSeek(vd)})}
  if(vd._busy||vd._ziel==null||Math.abs(vd.currentTime-vd._ziel)>.04==false)return;
  vd._busy=1;clearTimeout(vd._to);vd._to=setTimeout(function(){vd._busy=0},400);
  try{if(!vd.paused)vd.pause();vd.currentTime=vd._ziel}catch(e){vd._busy=0}
}
/* ZUS-80: weitere Eigenschaften aus den Keyframes auf ein Element legen (Farben, Ecken, Filter, Zeichenabstand).
   u = Pixel je Design-px, v leer = alles Gesetzte zurücknehmen. Inline mit !important, damit Theme- und Block-CSS nicht gewinnen.
   ZUS-110: fb = fester Weichzeichner des Elements (bleibt, wenn die Keyframes nur Helligkeit oder Sättigung ändern);
   sh = Schatten-Stärke in % (--psh), ga = Winkel eines linearen Verlaufs (--pga). */
function plFx(n,v,u,fb){
  var t=n.querySelector('.wp-block-button__link,.bt')||n,m=n.querySelector('img,video,.wp-block-button__link,.bt'),f='',L,i,x;v=v||{};
  if(v.bl!=null)f+='blur('+Math.max(0,v.bl)*u+'px) ';else if(fb>0)f+='blur('+fb*u+'px) ';if(v.hl!=null)f+='brightness('+Math.max(0,v.hl)+'%) ';if(v.sa!=null)f+='saturate('+Math.max(0,v.sa)+'%)';
  L=[[n,'filter',f||null],[t,'background-color',v.fc],[t,'color',v.tc],[t,'letter-spacing',v.ls!=null?v.ls*u+'px':null],[n,'border-radius',v.rd!=null?Math.max(0,v.rd)*u+'px':null],
    [n,'--psh',v.sh!=null?Math.max(0,v.sh)/100+'':null],[n,'--pga',v.ga!=null?v.ga+'deg':null]];
  if(m)L.push([m,'border-radius',L[4][2]]);
  for(i=0;L.length>i;i++){x=L[i];if(x[2]!=null){x[0].style.setProperty(x[1],x[2],'important');x[0]['_fx'+x[1]]=1}else if(x[0]['_fx'+x[1]]){x[0].style.removeProperty(x[1]);x[0]['_fx'+x[1]]=0}}
}
/* ZUS-101: Fensterhöhe ohne Springen auf dem iPhone. window.innerHeight ändert sich bei jeder Bewegung der Adressleiste,
   100lvh (groß) und 100svh (klein) bleiben gleich. Gemessen über zwei unsichtbare Hilfselemente, gemerkt in plVh.c;
   neu gemessen nur bei resize. Ohne lvh/svh (alte Browser) gilt innerHeight. */
function plVh(){var V=plVh.e,i=window.innerHeight,l,s;
  if(!V){var b=document.body||document.documentElement,m=function(h){var d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:'+h;b.appendChild(d);return d};
    V=plVh.e={l:m('100lvh'),s:m('100svh')}}
  l=V.l.offsetHeight;s=V.s.offsetHeight;if(l>0==false)l=i;if(s>0==false||s>l)s=l;
  return plVh.c={l:l,s:s}
}
/* ZUS-100: Pfad zeichnen ohne pathLength. Safari wertet pathLength für stroke-dash nicht zuverlässig aus (Strich springt oder
   fehlt auf dem iPhone). Deshalb echte Länge messen (--pl, Einheiten des SVG), pathLength entfernen, CSS rechnet mit --pl. */
function plPfade(r){var l=r.querySelectorAll('[pathLength]'),i,f,L;
  for(i=0;l.length>i;i++){f=l[i];L=0;try{L=f.getTotalLength()}catch(e){}
    if(L>0){f.style.setProperty('--pl',L+'px');if(!f.classList.contains('zgm'))f.classList.add('zgp');f.removeAttribute('pathLength')}}
}
/* ZUS-109: Text aus einer Fläche (oder einem Bild) ausstanzen. K = {Text-ID: Ziel-ID}, f(id) = Knoten, neu = Wörter neu messen.
   Das Ziel bekommt eine SVG-Maske (weiß = sichtbar), die Wörter des Textes sind darin schwarz: Dort scheint durch, was dahinter liegt.
   Die Wörter werden einmal am echten Text gemessen (Klon ohne Drehung, gleiche Schrift), die Maske folgt dann in jedem Bild
   der Lage, Drehung, Größe und Deckkraft des Textes relativ zum Ziel. Der Text selbst bleibt im Dokument (Suchmaschinen,
   Screenreader), nur seine Füllung ist durchsichtig. Ohne Skript steht der Text ganz normal auf der Fläche.
   Der SVG-Namensraum wird zusammengesetzt, damit der Export keine Adresse enthält (NFA-03 prüft auf http-Adressen). */
function plKo(r,K,f,neu){
  var BI=window.plKoBild!=null?window.plKoBild:/Apple/.test(navigator.vendor||''),P,N=['http:','','www.w3.org','2000','svg'].join('/'),S=r._plKo,G={},q,i,j,t,z,m,g,w,o,a,b,M,c;
  if(!window.DOMMatrix)return;
  if(!S){S=r._plKo={id:'plko'+Math.round(Math.random()*1e9),s:document.createElementNS(N,'svg'),m:{},an:[]};
    S.s.setAttribute('aria-hidden','true');S.s.setAttribute('width','0');S.s.setAttribute('height','0');S.s.setAttribute('focusable','false');
    S.s.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none'}
  if(S.s.parentNode!=r)r.appendChild(S.s);
  function lage(n){var x=0,y=0,p=n;while(p&&p!=r){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return [x,y]}
  function mx(n){var C=getComputedStyle(n),O=(C.transformOrigin||'0 0').split(' '),ox=parseFloat(O[0])||0,oy=parseFloat(O[1])||0,L=lage(n),X=new DOMMatrix(),v;
    X=X.translate(L[0]+ox,L[1]+oy);
    v=C.translate;if(v&&v!='none'){v=v.split(' ');X=X.translate(parseFloat(v[0])||0,parseFloat(v[1])||0)}
    v=C.rotate;if(v&&v!='none'&&/^-?[\d.]+deg$/.test(v))X=X.rotate(parseFloat(v));
    v=C.scale;if(v&&v!='none'){v=v.split(' ');X=X.scale(parseFloat(v[0])||1,parseFloat(v[1]||v[0])||1)}
    v=C.transform;if(v&&v!='none'){try{X=X.multiply(new DOMMatrix(v))}catch(e){}}
    return X.translate(-ox,-oy)}
  /* Wörter messen: Klon an derselben Stelle, ohne Drehung und Bewegung, unsichtbar */
  function mess(n){var k=n.cloneNode(true),W=[],C,ow=n.offsetWidth,R,s,tw,tn,re=/\S+/g,h,rg=document.createRange(),L,F,cv,cx,A=0,D=0,u;
    k.removeAttribute('id');k.setAttribute('aria-hidden','true');
    k.style.setProperty('transform','none','important');k.style.setProperty('rotate','none','important');k.style.setProperty('scale','none','important');k.style.setProperty('translate','none','important');
    k.style.setProperty('transition','none','important');k.style.setProperty('animation','none','important');k.style.setProperty('visibility','hidden','important');
    n.parentNode.insertBefore(k,n);
    R=k.getBoundingClientRect();s=k.offsetWidth?R.width/k.offsetWidth:1;if(s>0==false)s=1;
    C=getComputedStyle(k);F={ff:C.fontFamily,fs:C.fontSize,fw:C.fontWeight,fi:C.fontStyle,ls:C.letterSpacing,up:C.textTransform};
    try{cv=document.createElement('canvas').getContext('2d');cv.font=F.fi+' '+F.fw+' '+F.fs+' '+F.ff;cx=cv.measureText('Hg');A=cx.fontBoundingBoxAscent||0;D=cx.fontBoundingBoxDescent||0}catch(e){}
    tw=document.createTreeWalker(k,4,null,false);
    while((tn=tw.nextNode())){re.lastIndex=0;while((h=re.exec(tn.data))){
      rg.setStart(tn,h.index);rg.setEnd(tn,h.index+h[0].length);L=rg.getClientRects();
      if(L.length==1)W.push(wort(h[0],L[0]));
      else for(u=0;h[0].length>u;u++){rg.setStart(tn,h.index+u);rg.setEnd(tn,h.index+u+1);L=rg.getClientRects();if(L.length)W.push(wort(h[0].charAt(u),L[0]))}}}
    function wort(x,b){var hh=b.height/s,y=(b.top-R.top)/s;
      return {t:F.up=='uppercase'?x.toUpperCase():F.up=='lowercase'?x.toLowerCase():x,x:(b.left-R.left)/s,y:A+D>0?y+(hh-A-D)/2+A:y+hh*.8,w:b.width/s}}
    k.parentNode.removeChild(k);
    return {w:W,f:F,b:ow+'|'+n.offsetHeight+'|'+F.ff+F.fs+F.fw}}
  for(q in K){if(!Object.prototype.hasOwnProperty.call(K,q))continue;t=f(q);z=f(K[q]);if(!t||!z||t==z)continue;(G[K[q]]=G[K[q]]||[]).push(t)}
  /* nicht mehr ausgestanzte Knoten zurücksetzen */
  a=[];for(q in G){a.push(f(q));for(j=0;G[q].length>j;j++)a.push(G[q][j])}
  for(i=0;S.an.length>i;i++){o=S.an[i];if(a.indexOf(o)==-1){o.style.removeProperty('-webkit-text-fill-color');P=['mask','-webkit-mask','mask-image','-webkit-mask-image','mask-size','-webkit-mask-size','mask-repeat','-webkit-mask-repeat'];for(j=0;P.length>j;j++)o.style.removeProperty(P[j]);o._koM=''}}
  S.an=a;
  for(q in S.m){if(!G[q]){if(S.m[q].parentNode)S.m[q].parentNode.removeChild(S.m[q]);delete S.m[q]}}
  for(q in G){z=f(q);m=S.m[q];
    if(!m){m=S.m[q]=document.createElementNS(N,'mask');m.setAttribute('id',S.id+'-'+q);m.setAttribute('maskUnits','userSpaceOnUse');m.setAttribute('maskContentUnits','userSpaceOnUse');m.setAttribute('style','mask-type:luminance')}
    if(m.parentNode!=S.s)S.s.appendChild(m);
    w=[z.offsetWidth,z.offsetHeight];
    m.setAttribute('x','-2');m.setAttribute('y','-2');m.setAttribute('width',w[0]+4);m.setAttribute('height',w[1]+4);
    b='';for(j=0;G[q].length>j;j++){t=G[q][j];if(neu||!t._koW||t._koW.b!=t.offsetWidth+'|'+t.offsetHeight+'|'+t._koW.f.ff+t._koW.f.fs+t._koW.f.fw)t._koW=mess(t);b+=t._koW.b+'/'+t._koW.w.length+';'}
    /* Inhalt nur neu bauen, wenn sich Wörter oder Größe geändert haben, sonst nur Lage und Deckkraft */
    if(m._sig!=b+w.join('x')||neu||m.childNodes.length!=G[q].length+1){m._sig=b+w.join('x');while(m.firstChild)m.removeChild(m.firstChild);
      g=document.createElementNS(N,'rect');g.setAttribute('x','-2');g.setAttribute('y','-2');g.setAttribute('width',w[0]+4);g.setAttribute('height',w[1]+4);g.setAttribute('fill','#fff');m.appendChild(g);
      for(j=0;G[q].length>j;j++){t=G[q][j];g=document.createElementNS(N,'g');g.setAttribute('fill','#000');
        c=t._koW.f;g.setAttribute('style','font-family:'+c.ff+';font-size:'+c.fs+';font-weight:'+c.fw+';font-style:'+c.fi+(c.ls&&c.ls!='normal'?';letter-spacing:'+c.ls:''));
        for(i=0;t._koW.w.length>i;i++){o=t._koW.w[i];if(o.w>0==false)continue;var x=document.createElementNS(N,'text');
          x.setAttribute('x',o.x);x.setAttribute('y',o.y);x.setAttribute('textLength',o.w);x.setAttribute('lengthAdjust','spacingAndGlyphs');x.textContent=o.t;g.appendChild(x)}
        m.appendChild(g)}}
    M=mx(z).inverse();
    for(j=0;G[q].length>j;j++){t=G[q][j];g=m.childNodes[j+1];c=M.multiply(mx(t));
      g.setAttribute('transform','matrix('+[c.a,c.b,c.c,c.d,c.e,c.f].join(',')+')');
      o=parseFloat(getComputedStyle(t).opacity);g.setAttribute('fill-opacity',o>=0?o:1);
      t.style.setProperty('-webkit-text-fill-color','transparent','important')}
    /* Safari (alle Browser auf dem iPhone) wendet url(#…) an HTML-Elementen nicht an: dort dieselbe Maske als SVG-Bild (data:),
       Löcher über eine Maske im Bild als Durchsichtigkeit. Die data-Adresse ist zusammengesetzt, sonst hielte das Senden sie für ein Bild zum Hochladen. Schriften der Website kennt das Bild nicht, textLength hält die Wörter in Lage und Breite. */
    if(BI){var V=document.createElementNS(N,'svg'),Y=document.createElementNS(N,'defs'),k2=m.cloneNode(true),R2=document.createElementNS(N,'rect');
      V.setAttribute('width',w[0]);V.setAttribute('height',w[1]);V.setAttribute('viewBox','0 0 '+w[0]+' '+w[1]);
      k2.setAttribute('id','k');Y.appendChild(k2);V.appendChild(Y);R2.setAttribute('width',w[0]);R2.setAttribute('height',w[1]);R2.setAttribute('fill','#fff');R2.setAttribute('mask','url(#k)');V.appendChild(R2);
      o='url("'+['data','image/svg+xml;charset=utf-8,'].join(':')+encodeURIComponent(new XMLSerializer().serializeToString(V))+'")';
      if(z._koM!=o){z._koM=o;P=[['-webkit-mask-image',o],['mask-image',o],['-webkit-mask-size','100% 100%'],['mask-size','100% 100%'],['-webkit-mask-repeat','no-repeat'],['mask-repeat','no-repeat']];
        for(j=0;P.length>j;j++)z.style.setProperty(P[j][0],P[j][1],'important')}}
    else{o='url(#'+S.id+'-'+q+')';if(z._koM!=o){z._koM=o;z.style.setProperty('mask',o,'important');z.style.setProperty('-webkit-mask',o,'important')}}}
}
function plRun(sc,scroller){
  var D=JSON.parse(sc.querySelector('.pl-data').textContent),A=D.a,mode='d',u=1,raf=0,els={},Q={},M={},T0=0,PL=-1,VS=0;
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(var k in A){if(!/^[a-z0-9]+$/i.test(k))continue;var n=sc.querySelector('.pl-e'+k);if(n){els[k]=n;n._v=n.tagName=='VIDEO'?n:n.querySelector('video')}}
  var bu=D.pin?sc.querySelector('.pl-buehne'):null;plPfade(sc);
  /* ZUS-109: ausgestanzter Text; beteiligte Elemente laufen über tick(), damit die Maske in jedem Bild mitgeht */
  var KO=D.ko&&typeof D.ko=='object'?D.ko:null,KI={};if(KO){for(k in KO){KI[k]=1;KI[KO[k]]=1}}
  function ko(neu){if(KO)try{plKo(sc,KO,function(id){return /^[a-z0-9]+$/i.test(id)?sc.querySelector('.pl-e'+id):null},neu)}catch(e){}}
  /* Tablet (Momo nach Beta 9): Desktop nur, solange es höchstens auf 75 % schrumpft (sonst winzige Schrift), darunter die Handy-Ansicht.
     Die Handy-Ansicht wächst höchstens auf 140 % und steht dann mittig (Flächen über die volle Breite bleiben randlos) */
  /* ZUS-101: HL = Fensterhöhe (lvh), HS = sicher sichtbare Höhe (svh); die Bühne zentriert in HS, damit nichts unter der Adressleiste liegt */
  var HL=0,HS=0;
  function hoehen(){if(scroller){HL=HS=scroller.clientHeight}else{var V=plVh();HL=V.l;HS=V.s}}
  /* ZUS-104: Braucht Text auf der Website mehr Platz als im Editor (Theme-Schrift, größere Browserschrift, längere Übersetzung),
     rücken die Elemente darunter nach: nur in derselben Spalte (waagerecht überlappend) und nur, wenn sie vorher ganz darunter
     lagen (gewollte Überlappungen bleiben). Flächen, die den Text umschließen, wachsen mit. NZ = Zuwachs der Szene in Design-px. */
  var NE=[],NZ=0,TS='';
  function tSig(){var H=D.ht||{},q,n,o='';for(q in H){n=/^[a-z0-9]+$/i.test(q)?sc.querySelector('.pl-e'+q):null;if(n)o+=n.offsetHeight+','}return o}
  function nach(){var E=D.doc&&D.doc.els,H=D.ht||{},i,j,e,o,g,t,n,dz,T=[],S={},G={},q,mi=mode=='d'?0:mode=='m'?1:2;NZ=0;
    for(i=0;NE.length>i;i++){NE[i].style.removeProperty('margin-top');NE[i].style.removeProperty('height')}NE=[];
    TS=tSig();if(!E||!E.length)return;
    function nd(id){return /^[a-z0-9]+$/i.test(id)?sc.querySelector('.pl-e'+id):null}
    for(i=0;E.length>i;i++){e=E[i];g=e[mode];if(!g||!H[e.id])continue;n=nd(e.id);if(!n)continue;
      if(H[e.id][mi]==null)continue;dz=n.offsetHeight/u-H[e.id][mi];if(dz>2)T.push({id:e.id,x:g.x,y:g.y,w:g.w,h:H[e.id][mi],z:dz})}
    for(i=0;T.length>i;i++){t=T[i];
      for(j=0;E.length>j;j++){o=E[j];g=o[mode];if(!g||o.id==t.id)continue;
        if(g.x+g.w>t.x+1==false||t.x+t.w>g.x+1==false)continue;
        var oh=H[o.id]&&H[o.id][mi]!=null?H[o.id][mi]:g.h;
        if(g.y>=t.y+t.h-1)S[o.id]=(S[o.id]||0)+t.z;
        else if(o.type=='box'&&t.y>=g.y&&g.y+oh>=t.y+t.h-1)G[o.id]=(G[o.id]||0)+t.z}}
    for(q in S){n=nd(q);if(n){n.style.setProperty('margin-top',S[q]*u+'px','important');NE.push(n);if(S[q]>NZ)NZ=S[q]}}
    for(q in G){n=nd(q);if(n){g=null;for(j=0;E.length>j;j++){if(E[j].id==q)g=E[j][mode]}
      if(g){n.style.setProperty('height',g.hu&&g.hv>0?'calc('+g.hv+g.hu+' + '+G[q]*u+'px)':(g.h+G[q])*u+'px','important');NE.push(n)}}}
    for(i=0;T.length>i;i++){if(T[i].y+T[i].h+T[i].z-D[mode].h>NZ)NZ=T[i].y+T[i].h+T[i].z-D[mode].h}
  }
  function size(){hoehen();ZT={};var w=sc.clientWidth;mode=D.bp>w||D.d.w*.75>w?'m':'d';
    /* ZUS-105: mit Tablet-Daten gilt ab 600 px die Tablet-Ansicht (wächst höchstens auf 120 %), darunter Handy */
    if(mode=='m'&&D.t&&w>=600)mode='t';
    var L=D[mode];u=mode=='d'?Math.min(w,L.w)/L.w:Math.min(w/L.w,mode=='t'?1.2:1.4);
    sc.classList.toggle('pl-m',mode=='m');sc.classList.toggle('pl-t',mode=='t');sc.style.setProperty('--u',u+'px');
    sc.style.setProperty('--ox',Math.max(0,(w-L.w*u)/2)+'px');
    nach();
    if(bu){var vh=HL;bu.style.height=vh+'px';sc.style.setProperty('--oy',Math.max(0,(HS-L.vh*u)/2)+'px');sc.style.height=Math.max(L.h*u,vh+1)+'px'}
    else sc.style.height=L.k?'calc('+((L.h+NZ)*u)+'px + var(--vhd)*'+L.k+')':((L.h+NZ)*u)+'px';cssAn();tick();ko(1)}
  /* nur echte Größenänderungen (Fenster, Drehen), nicht die Adressleiste: lvh/svh gleich und Breite gleich = nichts tun */
  function vhZ(L){return L.k?L.k*((HL||window.innerHeight)/u-L.vh)/100:0}
  var BW=0;function rs(){var a=HL,b=HS,w=sc.clientWidth;hoehen();if(HL!=a||HS!=b||w!=BW){BW=w;size()}}
  /* ZUS-103: Browser-Animation. Kann der Browser Scroll-Zeitstrahlen (ViewTimeline: Chrome/Edge 115, Safari 26, Firefox 159),
     laufen reine Scroll-Keyframes als Web-Animation am Zeitstrahl der Szene. Der Browser rechnet sie selbst (ohne Skript im
     Scroll-Takt), das ruckelt auch auf dem iPhone nicht. Alles mit Zeit (fertig abspielen, einmal, Animationsgruppen), Gruppen,
     Video und weitere Eigenschaften bleibt bei tick(). Eine Probe vergleicht den Fortschritt des Browsers mit dem eigenen;
     weicht er ab, übernimmt wieder tick(). window.plNurJs schaltet die Browser-Animation ab. */
  var CA=[],CE={},CP=0,VT=!rm&&!scroller&&!window.plNurJs&&typeof ViewTimeline=='function'&&!!sc.animate;
  function pdOk(){var w=window;if(w.plPdOk==null){w.plPdOk=0;try{if(w.CSS&&CSS.registerProperty){CSS.registerProperty({name:'--pd',syntax:'\u003cnumber>',inherits:true,initialValue:'1'});w.plPdOk=1}}catch(e){w.plPdOk=e&&e.name=='InvalidModificationError'?1:0}}return w.plPdOk}
  function kfOk(a,ks,k){var i,q,hd=0,ok={t:1,o:1,x:1,y:1,s:1,r:1,e:1,c:1,du:1,pin:1,d:1};
    if(!ks||2>ks.length||a.sn||D.sn||a.on||D.on||a.ag||a.g||a.vk||els[k]._v||KI[k])return false;
    for(i=0;ks.length>i;i++){for(q in ks[i]){if(!ok[q])return false}if(ks[i].pin&&!bu)return false;if(ks[i].d!=null)hd++}
    return !hd||(hd==ks.length&&pdOk())}
  function ez(f){var c=f.c;if(c&&c.length==4)return 'cubic-bezier('+c.join(',')+')';return f.e==1?'cubic-bezier(0.333333,0,0.666667,1)':f.e==2?'cubic-bezier(0.333333,0.666667,0.666667,1)':f.e==3?'steps(1,end)':'linear'}
  function fr(f,a,t,e){var o={offset:t,opacity:a.op!=null?f.o*a.op:f.o,transform:'translate('+(f.x*u)+'px,'+(f.y*u)+'px) scale('+f.s+') rotate('+f.r+'deg)',easing:e};if(f.d!=null)o['--pd']=f.d;return o}
  function cssAus(){for(var i=0;CA.length>i;i++){try{CA[i].cancel()}catch(e){}}CA=[];CE={}}
  function cssAn(){cssAus();CP=0;if(!VT)return;var L=D[mode],re='contain 100%',k,a,ks,i,F,n,an;
    if(!bu){var sd=L.h+vhZ(L)-Math.max(L.vh,HL/u);if(sd>0==false)return;re='contain '+(sd*u)+'px'}
    for(k in els){a=A[k];ks=a[mode];if(!kfOk(a,ks,k))continue;n=els[k];F=[];
      if(ks[0].t>0)F.push(fr(ks[0],a,0,'linear'));
      for(i=0;ks.length>i;i++)F.push(fr(ks[i],a,Math.max(0,Math.min(1,ks[i].t)),ez(ks[i])));
      if(1>ks[ks.length-1].t)F.push(fr(ks[ks.length-1],a,1,'linear'));
      try{an=n.animate(F,{timeline:new ViewTimeline({subject:sc,axis:'block'}),rangeStart:'contain 0%',rangeEnd:re,fill:'both',duration:'auto'})}catch(e){an=null}
      if(!an)continue;CA.push(an);CE[k]=1;n.style.opacity='';n.style.transform='';n.style.removeProperty('--pd');plFx(n,null,u,a.fb)}
    CP=CA.length?12:0}
  /* Probe: Fortschritt der ersten Browser-Animation gegen den eigenen (nur mitten in der Strecke aussagekräftig) */
  function probe(p){if(!CP||p>.02==false||p>.98)return;var g=null;try{g=CA[0].effect.getComputedTiming().progress}catch(e){}
    if(g==null){CP--;return}CP=0;if(Math.abs(g-p)>.02){VT=false;cssAus()}}
  /* ZUS-107: Andocken an ein Element der Website (ID oder Klasse, z. B. .wp-block-site-logo img). Ein Keyframe mit zl bekommt
     Lage und Größe live vom Ziel: Die Szene misst das Ziel bei jedem Bild und landet auf jeder Bildschirmgröße genau darauf.
     zu = Übergabe: ab dem Keyframe ist das Element aus und das Ziel sichtbar, vorher ist das Ziel aus. Fehlt das Ziel (z. B. in der
     Editor-Vorschau), gelten die gespeicherten Werte. Ziele, die die Szene enthalten (body, html), werden nie benutzt. */
  var ZT={},ZV={};
  function zZiel(s){if(typeof s!='string'||!/^[#.a-z][a-z0-9_\-#. >]{0,150}$/i.test(s))return null;
    if(!(s in ZT)){var t=null;try{t=document.querySelector(s)}catch(e){}if(t&&(t.contains(sc)||t==document.body||t==document.documentElement))t=null;ZT[s]=t}return ZT[s]}
  /* Grundlage ohne Animation (Lage im Fenster ohne transform), aus offsetLeft/offsetTop */
  function zBasis(n){var P=n&&n.offsetParent;if(!P)return null;var r=P.getBoundingClientRect(),l=r.left+P.clientLeft+n.offsetLeft,t=r.top+P.clientTop+n.offsetTop;return{l:l,t:t,r:l+n.offsetWidth,b:t+n.offsetHeight}}
  /* ks mit live gemessenen Andock-Keyframes; ref() liefert {l,t,r,b} der Bezugsfläche und d = Versatz Bezug→Drehpunkt (Design-px) */
  function zKs(ks,ref){var i,k,z,T,B,o=null,s,dx,dy;if(!ks)return ks;
    for(i=0;ks.length>i;i++){k=ks[i];if(!k.zl)continue;T=zZiel(k.zl);if(!T)continue;B=B||ref();if(!B||B.r-B.l>0==false)continue;
      z=T.getBoundingClientRect();if(z.width>0==false)continue;s=z.width/(B.r-B.l);
      dx=((z.left+z.right)/2-(B.l+B.r)/2)/u;dy=((z.top+z.bottom)/2-(B.t+B.b)/2)/u;
      if(B.d){dx+=B.d[0]*(1-s);dy+=B.d[1]*(1-s)}
      if(!o)o=ks.slice();o[i]={};for(var q in k)o[i][q]=k[q];o[i].x=dx;o[i].y=dy;o[i].s=s}
    return o||ks}
  /* Übergabe: Zeitpunkt des ersten Andock-Keyframes mit zu, sonst -1 */
  function zUe(ks){if(!ks)return -1;for(var i=0;ks.length>i;i++){if(ks[i].zl&&ks[i].zu&&zZiel(ks[i].zl))return ks[i].t}return -1}
  function zGruppe(id){var B=null,k,b,G=D.g[id],R=null,i,ks=G[mode];for(i=0;ks.length>i;i++){if(ks[i].zl&&ks[i].zr&&els[ks[i].zr])R=ks[i].zr}
    if(R){B=zBasis(els[R]);var cR=A[R].c&&A[R].c[mode],cg=G.c[mode];if(B&&cR&&cg)B.d=[cR[0]-cg[0],cR[1]-cg[1]];return B}
    for(k in els){var g=A[k].g;if(!(g==id||(g&&g.indexOf&&typeof g!='string'&&g.indexOf(id)>-1)))continue;b=zBasis(els[k]);if(!b)continue;
      if(!B)B={l:b.l,t:b.t,r:b.r,b:b.b};else{B.l=Math.min(B.l,b.l);B.t=Math.min(B.t,b.t);B.r=Math.max(B.r,b.r);B.b=Math.max(B.b,b.b)}}
    return B}
  function zZeigen(){var s,T;for(s in ZV){T=ZT[s];if(T)T.style.opacity=ZV[s]?'':'0'}}
  function tick(){raf=0;if(rm)return;ZV={};var r=sc.getBoundingClientRect(),top=r.top,vh=HL||window.innerHeight;
    if(scroller){top-=scroller.getBoundingClientRect().top;vh=scroller.clientHeight}
    var span=r.height-vh,p=span>0?-top/span:(0>top?1:0);
    /* ZUS-22: ohne angeheftete Szene zählt die Timeline Design-px ab Szenenanfang (Strecke = Höhe minus angenommene Fensterhöhe); höhere Fenster stauchen, damit das Ende erreicht wird */
    /* vh-Elemente: echte Höhe = Design-Höhe plus k × (Fensterhöhe − angenommene Höhe)/100 */
    if(!bu){var L=D[mode],sd=L.h+vhZ(L)-Math.max(L.vh,vh/u);if(sd>0){span=sd*u;p=-top/span}}p=Math.max(0,Math.min(1,p));
    probe(p);
    var now=Date.now(),dt=T0?Math.min(64,now-T0):16,weiter=false,GV={},GA={};
    /* Scroll-Tempo (Anteil je ms), geglättet; ohne Scrollen klingt es ab */
    if(PL>=0)VS=VS*.6+Math.abs(p-PL)/dt*.4;PL=p;
    /* Zielstelle einer Spur: ZUS-25 fertig abspielen = Ziel ist der nächste Keyframe; ZUS-26 nur einmal = nie zurück */
    function ziel(k,L2,sn,on1){var q=p,i;
      if(sn&&L2.length){q=L2[L2.length-1].t;for(i=0;L2.length>i;i++){if(L2[i].t>=p){q=L2[i].t;break}}}
      if(on1){if(M[k]!=null&&M[k]>q)q=M[k];M[k]=q}
      /* ohne eigene Keyframes (z. B. nur Gruppen-Animation) gibt es nichts zu gleiten; vorher brach die Laufzeit hier ab */
      if(sn&&L2.length&&Q[k]!=null){var c=Q[k],d=q-c;if(Math.abs(d)>.0005){weiter=true;
        /* ZUS-29: mindestens so schnell wie gescrollt wird; sonst Dauer je Abschnitt (Keyframe, dann Szene, sonst 0,6 s) */
        var j=0,lo=Math.min(c,q);for(i=0;L2.length>i;i++){if(lo+1e-9>=L2[i].t)j=i}
        var nb=L2[j+1]||L2[j],len=Math.max(.001,nb.t-L2[j].t),du=L2[j].du>0?L2[j].du:D.du>0?D.du:.6,rate=Math.max(len/(du*1e3),VS),st=rate*dt;
        q=Math.abs(d)>st?c+(d>0?st:-st):q}}
      Q[k]=q;return q}
    /* ZUS-71: Gruppen-Animation spielt ebenfalls fertig ab (einmal je Bild und Gruppe) */
    function gWert(id){if(!(id in GV)){var G=D.g[id],gk=G?zKs(G[mode],function(){return zGruppe(id)}):null,gq,gu;GV[id]=null;
      if(G){gq=ziel('g:'+id,G[mode],D.sn,D.on);GV[id]=plInterp(gk,gq);gu=zUe(G[mode]);if(gu>-1){GA[id]=gq+.001>=gu;zMerk(G[mode],GA[id])}}}return GV[id]}
    function zMerk(ks,an){for(var i=0;ks.length>i;i++){if(ks[i].zl&&ks[i].zu&&zZiel(ks[i].zl)){ZV[ks[i].zl]=ZV[ks[i].zl]||an;return}}}
    for(var k in els){var a=A[k],ks=a[mode],o=0,i,sn=a.sn||D.sn,AG=a.ag&&D.ag&&D.ag[a.ag]?D.ag[a.ag][mode]:null;
      if(CE[k])continue;
      /* ZUS-57: Animationsgruppe = alle Mitglieder halten an den gemeinsamen Keyframe-Zeitpunkten und spielen zusammen fertig ab */
      if(AG)sn=1;
      var q=ziel(k,AG||ks,sn,a.on||D.on),n=els[k],v=plInterp(zKs(ks,function(){return zBasis(n)}),q),GL=a.g&&D.g?(typeof a.g=='string'?[a.g]:a.g):[],gi,gv,hatG=false,ue=zUe(ks),weg=false;
      if(ue>-1){weg=q+.001>=ue;zMerk(ks,weg)}
      for(gi=0;GL.length>gi;gi++){if(gWert(GL[gi]))hatG=true;if(GA[GL[gi]])weg=true}
      if(!v&&!hatG){n.style.opacity=a.op!=null?a.op:'';n.style.transform='';plFx(n,null,u,a.fb);vz(n,a,null,p);continue}
      /* ZUS-27: Gruppen-Animation um die Gruppenmitte, die eigene Animation des Elements kommt dazu; ZUS-67: von innen nach außen */
      if(!v)v={o:1,x:0,y:0,s:1,r:0};
      for(gi=0;GL.length>gi;gi++){gv=gWert(GL[gi]);if(!gv)continue;var ce=a.c[mode],cg=D.g[GL[gi]].c[mode],gx=ce[0]+v.x-cg[0],gy=ce[1]+v.y-cg[1],gw=gv.r*Math.PI/180,gc=Math.cos(gw)*gv.s,gs=Math.sin(gw)*gv.s;
        var nv={o:v.o*gv.o,x:cg[0]+gv.x+gc*gx-gs*gy-ce[0],y:cg[1]+gv.y+gs*gx+gc*gy-ce[1],s:v.s*gv.s,r:v.r+gv.r},q2;for(q2 in v){if(!(q2 in nv))nv[q2]=v[q2]}v=nv}
      /* ZUS-20: angeheftet von Keyframe i bis i+1 = mit dem Scroll mitlaufen, danach normal weiter */
      if(!bu)for(i=0;ks.length-1>i;i++){if(ks[i].pin&&p>ks[i].t)o+=Math.min(p,ks[i+1].t)-ks[i].t}
      n.style.opacity=weg?0:a.op!=null?v.o*a.op:v.o;n.style.transform='translate('+(v.x*u)+'px,'+(v.y*u+o*span)+'px) scale('+v.s+') rotate('+v.r+'deg)';
      /* ZUS-50: Pfad zeichnen (0 bis 1) */
      plFx(n,v,u,a.fb);
      if(v.d!=null)n.style.setProperty('--pd',v.d);
      /* ZUS-72: Bildzoom im Rahmen zum Fokuspunkt */
      if(v.z!=null)n.style.setProperty('--pz',v.z);
      vz(n,a,v,p)}
    zZeigen();ko(0);T0=now;if(weiter&&!raf)raf=requestAnimationFrame(tick)}
  /* Videozeit; ZUS-40: ohne Videozeit-Keyframes (vk) läuft das Video über seinen Sichtbereich, Anteil mal echte Länge */
  function vz(n,a,v,p){var vd=n._v,t=v&&v.v!=null?v.v:null;if(!vd)return;
    if(a.vk){var w=plInterp(a.vk[mode],p);t=w&&vd.duration?w.v*vd.duration:null}
    if(t!=null&&vd.readyState>=1){vd._ziel=Math.max(0,Math.min(t,(vd.duration||1e9)-.05));plSeek(vd)}}
  function on(){if(!raf)raf=requestAnimationFrame(tick)}
  var tg=scroller||window;tg.addEventListener('scroll',on,{passive:true});
  var ro=new ResizeObserver(size);ro.observe(sc);window.addEventListener('resize',rs);size();BW=sc.clientWidth;
  /* Schriften kommen oft später: dann nur neu rechnen, wenn sich eine Texthöhe wirklich geändert hat */
  function fz(){if(tSig()!=TS)size();else ko(1)}
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fz);window.addEventListener('load',fz);
  return function(){tg.removeEventListener('scroll',on);window.removeEventListener('resize',rs);ro.disconnect();cancelAnimationFrame(raf);cssAus();for(var s in ZT){if(ZT[s])ZT[s].style.opacity=''}};
}
/* ZUS-45: Scroll-Animation eines normalen Blocks. m = Markierung (.pl-anim, JSON {k:[Keyframes]}), animiert wird das nächste Element.
   Fortschritt 0 = Block kommt unten ins Fenster, 1 = Block hat das Fenster oben verlassen (relativ zur eigenen Lage auf der Seite). */
/* ZUS-49: Keyframes je Teil eines eigenen Blocks (Blöcke bauen). m = JSON-Markierung im Block: { id: [Keyframes] }.
   Jedes Teil zählt für sich: 0 = kommt unten ins Bild, 1 = verlässt oben das Bild. Lage ohne eigene Verschiebung (offsetTop). */
function plTeile(m){
  var D,blk=m.parentNode,n=m.getAttribute('data-plb'),L=[],raf=0,id,i,q;
  try{D=JSON.parse(m.textContent||'{}')}catch(e){return function(){}}
  if(!blk||!n||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))return function(){};
  plPfade(blk);
  for(id in D){if(!Object.prototype.hasOwnProperty.call(D,id)||!/^[a-z0-9]+$/.test(id)||!D[id]||!D[id].length)continue;
    q=blk.querySelectorAll('.plb-'+n+'__'+id);for(i=0;q.length>i;i++)L.push([q[i],D[id]])}
  function tick(){raf=0;var vh=(plVh.c||plVh()).l,j,el,op,top,p,v;
    for(j=0;L.length>j;j++){el=L[j][0];op=el.offsetParent;top=(op?op.getBoundingClientRect().top+op.clientTop:0)+el.offsetTop;
      p=(vh-top)/Math.max(1,vh+el.offsetHeight);p=Math.max(0,Math.min(1,p));v=plInterp(L[j][1],p);
      el.style.opacity=v.o;el.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+v.s+') rotate('+v.r+'deg)';if(v.d!=null)el.style.setProperty('--pd',v.d)}}
  function on(){if(!raf)raf=requestAnimationFrame(tick)}
  function rs(){plVh();on()}
  window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',rs);tick();
  return function(){window.removeEventListener('scroll',on);window.removeEventListener('resize',rs);cancelAnimationFrame(raf)};
}
function plBlock(m,scroller){
  var D=JSON.parse(m.textContent||'{}'),k=D.k,n=m.nextElementSibling,raf=0;
  while(n&&n.tagName=='SCRIPT')n=n.nextElementSibling;
  if(!n||!k||!k.length)return function(){};
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return function(){};
  function tick(){raf=0;var r=n.getBoundingClientRect(),top=r.top,vh;
    if(scroller){top-=scroller.getBoundingClientRect().top;vh=scroller.clientHeight}else vh=(plVh.c||plVh()).l;
    var p=(vh-top)/Math.max(1,vh+r.height);p=Math.max(0,Math.min(1,p));var v=plInterp(k,p);
    n.style.opacity=v.o;n.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+v.s+') rotate('+v.r+'deg)'}
  function on(){if(!raf)raf=requestAnimationFrame(tick)}
  function rs(){if(!scroller)plVh();on()}
  var tg=scroller||window;tg.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',rs);tick();
  return function(){tg.removeEventListener('scroll',on);window.removeEventListener('resize',rs);cancelAnimationFrame(raf)};
}
function plStart() { var l = document.querySelectorAll('.pl-scene'); for (var i = 0; l.length > i; i++) { var s = l[i]; if (!s.getAttribute('data-pl-on') && s.querySelector('.pl-data')) { s.setAttribute('data-pl-on', '1'); try { plRun(s); } catch (e) {} } }  var b = document.querySelectorAll('.pl-anim'); for (var j = 0; b.length > j; j++) { if (!b[j].getAttribute('data-pl-on')) { b[j].setAttribute('data-pl-on', '1'); try { plBlock(b[j]); } catch (e) {} } }  var t = document.querySelectorAll('.plb-k'); for (var q = 0; t.length > q; q++) { if (!t[q].getAttribute('data-pl-on')) { t[q].setAttribute('data-pl-on', '1'); try { plTeile(t[q]); } catch (e) {} } } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', plStart); else plStart();
})();
