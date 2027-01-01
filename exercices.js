/* ============================================================
   JAN — exercices à manipuler (v12)
   Trois façons de répondre en plus du choix multiple :
     tri   : ranger des cartes dans deux paniers
     ordre : remettre des étiquettes dans l’ordre
     place : poser un objet au bon endroit sur l’étagère
   + les générateurs de questions qui les utilisent.
   Une question « à manipuler » porte q.ui ; le reste du moteur est dans index.html.
============================================================ */

/* ---------- OUTILS ---------- */
// Fabrique n questions sans répéter deux fois la même
function sansDoublon(gen,n){
  const qs=[],vus=new Set();
  for(let i=0;i<n;i++){let q;for(let k=0;k<15;k++){q=gen(i);if(!vus.has(signature(q)))break;}vus.add(signature(q));qs.push(q);}
  return qs;
}
function signature(q){
  if(q.ui)return q.ui.type+JSON.stringify(q.ui.items||q.ui.cible)+(q.sentence||'');
  const bon=q.answers.find(a=>a.correct);
  return[q.text,q.sentence,q.equation,q.wordDisplay,q.imageHint,bon.text||bon.html].join('|');
}
// Glisse des questions à manipuler aux places indiquées
function avecUi(qs,gens,places){
  const g=shuffle(gens);places.forEach((p,i)=>{if(g.length&&p<qs.length)qs[p]=g[i%g.length]();});return qs;
}
function vue1(e){return v3('count',{list:[e]},'u3','<span class="u-emo">'+e+'</span>');}

/* ---------- AFFICHAGE DES QUESTIONS À MANIPULER ---------- */
// fini(bool) est appelé une seule fois, quand la réponse est complète
function montrerUi(q,hote,fini){({tri:uiTri,ordre:uiOrdre,place:uiPlace})[q.ui.type](q,hote,fini);}
function el(tag,cls,txt){const e=document.createElement(tag);e.className=cls;if(txt!=null)e.textContent=txt;return e;}

function uiTri(q,hote,fini){
  const items=q.ui.items,box=el('div','tri'),carte=el('div','tri-carte'),paniers=el('div','tri-paniers');
  let i=0,err=0,bloque=false;
  const bins=q.ui.paniers.map((b,k)=>{
    const p=el('button','tri-panier p'+k);p.append(el('div','tri-nom',b),el('div','tri-dedans'));
    p.onclick=()=>poser(k);paniers.append(p);return p;
  });
  const montrer=()=>{const it=items[i];carte.className='tri-carte';void carte.offsetWidth;carte.classList.add('entre');
    carte.textContent=(it.e?it.e+' ':'')+it.t;
    if(i)speak(it.t,.85);};
  function poser(k){
    if(bloque||i>=items.length)return;bloque=true;
    const it=items[i],ok=it.k===k;
    if(!ok){err++;carte.classList.add('non');playSound('wrong');}
    setTimeout(()=>{
      const jeton=el('span','tri-jeton'+(ok?'':' corrige'),(it.e?it.e+' ':'')+it.t);
      bins[it.k].querySelector('.tri-dedans').append(jeton);
      bins[it.k].classList.remove('hop');void bins[it.k].offsetWidth;bins[it.k].classList.add('hop');
      i++;bloque=false;
      if(i<items.length)montrer();
      else{carte.className='tri-carte vide';carte.textContent=err?(err===1?'1 carte à revoir':err+' cartes à revoir'):'Tout est bien rangé !';
        bins.forEach(b=>b.disabled=true);fini(err<=1);}
    },ok?120:650);
  }
  box.append(carte,paniers);hote.append(box);montrer();
}

function uiOrdre(q,hote,fini){
  const bon=q.ui.items;let melange=shuffle(bon),essais=0;
  for(let k=0;k<20&&melange.join('|')===bon.join('|');k++)melange=shuffle(bon);
  const box=el('div','ordre'+(q.ui.lignes?' lignes':'')),ligne=el('div','ordre-ligne'),stock=el('div','ordre-stock'),ok=el('button','ordre-ok','✔️ J’ai fini');
  const poses=[];
  const cartes=melange.map(t=>{const c=el('button','ordre-carte',t);c.onclick=()=>{
    const k=poses.indexOf(c);
    if(k>=0){if(c.classList.contains('juste'))return;poses.splice(k,1);stock.append(c);}
    else{poses.push(c);ligne.append(c);}
    c.classList.remove('hop');void c.offsetWidth;c.classList.add('hop');maj();};stock.append(c);return c;});
  const maj=()=>{ok.disabled=poses.length<bon.length;ligne.classList.toggle('vide',!poses.length);};
  ok.onclick=()=>{
    const faux=poses.findIndex((c,i)=>c.textContent!==bon[i]);
    if(faux<0){cartes.forEach(c=>{c.disabled=true;c.classList.add('juste');});ok.remove();return fini(true);}
    // À partir de 4 étiquettes : un deuxième essai, le début juste reste en place
    if(bon.length>=4&&!essais++){
      playSound('wrong');
      poses.slice(0,faux).forEach(c=>c.classList.add('juste'));
      poses.splice(faux).forEach(c=>stock.append(c));maj();
      aide.textContent=faux?'Le début est juste. Continue !':'Presque ! Cherche bien la première étiquette.';
      speak(aide.textContent,.9);return;
    }
    ok.remove();aide.remove();stock.remove();ligne.replaceChildren(...bon.map(t=>{const c=el('button','ordre-carte juste',t);c.disabled=true;return c;}));
    fini(false);
  };
  const aide=el('div','ordre-aide',q.ui.aide||'');
  box.append(ligne,aide,stock,ok);hote.append(box);maj();
}

// Étagère : cases = [{x,y,e}], cible = [x,y]
function etagere(u,clic){
  const g=el('div','etagere');g.style.setProperty('--n',u.cols);
  for(let y=0;y<u.rangs;y++)for(let x=0;x<u.cols;x++){
    const o=u.cases.find(c=>c.x===x&&c.y===y),c=el(o||!clic?'div':'button','eta-case'+(o?' pleine':''));
    if(o)c.innerHTML=vue1(o.e);
    else if(clic){c.setAttribute('aria-label','Case '+(x+1)+', étage '+(y+1));c.onclick=()=>clic(x,y,c,g);}
    c.dataset.c=x+','+y;g.append(c);
  }
  return g;
}
function uiPlace(q,hote,fini){
  const u=q.ui,box=el('div','place'),main=el('div','place-main');
  main.innerHTML='<span>À poser :</span>'+vue1(u.objet);
  const g=etagere(u,(x,y,c,grille)=>{
    const juste=x===u.cible[0]&&y===u.cible[1];
    grille.querySelectorAll('button').forEach(b=>b.disabled=true);
    c.innerHTML=vue1(u.objet);c.classList.add(juste?'juste':'faux');
    if(!juste){const b=grille.querySelector('[data-c="'+u.cible.join(',')+'"]');b.classList.add('attendu');b.innerHTML=vue1(u.objet);}
    main.classList.add('parti');fini(juste);
  });
  box.append(main,g);hote.append(box);
}

/* ---------- DANS L’ESPACE ---------- */
const REL_CASE={'à gauche':[-1,0],'à droite':[1,0],'au-dessus':[0,-1],'en dessous':[0,1]};
function justeRel(rel,o){return'juste '+rel+' '+deForm(o[1]);}
// niv 1 : une rangée ; 2 : étagère, un repère ; 3 : étagère, deux repères
function qPlace(niv){
  const o=shuffle(POS_OBJ),obj=o[0],u={type:'place',objet:obj[0],cases:[]};let phrase;
  if(niv===1){
    Object.assign(u,{cols:5,rangs:1});const rel=pick(['à gauche','à droite']),x=rnd(1,3);
    u.cases=[{x,y:0,e:o[1][0]}];u.cible=[x+REL_CASE[rel][0],0];phrase=justeRel(rel,o[1]);
  }else if(niv===2){
    Object.assign(u,{cols:3,rangs:3});const rel=pick(Object.keys(REL_CASE)),d=REL_CASE[rel];
    const x=d[0]<0?rnd(1,2):d[0]>0?rnd(0,1):rnd(0,2),y=d[1]<0?rnd(1,2):d[1]>0?rnd(0,1):rnd(0,2);
    u.cible=[x+d[0],y+d[1]];u.cases=[{x,y,e:o[1][0]}];phrase=justeRel(rel,o[1]);
    const libres=[];for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(!(a===x&&b===y)&&!(a===u.cible[0]&&b===u.cible[1]))libres.push([a,b]);
    shuffle(libres).slice(0,2).forEach((c,i)=>u.cases.push({x:c[0],y:c[1],e:o[2+i][0]}));
  }else{
    Object.assign(u,{cols:3,rangs:3});
    if(Math.random()<.35){const y=rnd(0,2);u.cible=[1,y];u.cases=[{x:0,y,e:o[1][0]},{x:2,y,e:o[2][0]}];phrase='entre '+o[1][1]+' et '+o[2][1];}
    else{
      const h=pick(['à gauche','à droite']),v=pick(['au-dessus','en dessous']);
      const x=h==='à droite'?rnd(1,2):rnd(0,1),y=v==='en dessous'?rnd(1,2):rnd(0,1);u.cible=[x,y];
      u.cases=[{x:x-REL_CASE[h][0],y,e:o[1][0]},{x,y:y-REL_CASE[v][1],e:o[2][0]}];
      phrase=justeRel(h,o[1])+' et '+justeRel(v,o[2]);
    }
    const pris=u.cases.map(c=>c.x+','+c.y).concat(u.cible.join(',')),libres=[];
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(!pris.includes(a+','+b))libres.push([a,b]);
    const c=pick(libres);u.cases.push({x:c[0],y:c[1],e:o[3][0]});
  }
  const s='Pose '+obj[1]+' '+phrase+'.';
  return{text:'Touche la bonne case.',sentence:s,_speak:s,ui:u,answers:[],explain:cap(obj[1])+' est '+phrase+'.'};
}
// Lire une rangée d’animaux
function qRangee(P){
  const r=shuffle(POS_OBJ).slice(0,5),k=rnd(1,3),t=P>=3?pick(['g','d','e']):pick(['g','d']);
  const bon=t==='g'?r[k-1]:t==='d'?r[k+1]:r[k];
  const txt=t==='e'?'Qui est entre '+r[k-1][1]+' et '+r[k+1][1]+' ?':'Qui est juste '+(t==='g'?'à gauche ':'à droite ')+deForm(r[k][1])+' ?';
  // le voisin de l’autre côté est toujours proposé : c’est l’erreur à repérer
  const autre=t==='g'?r[k+1]:t==='d'?r[k-1]:r[k-1];
  const d=[autre].concat(shuffle(r.filter(x=>x!==bon&&x!==autre&&(t==='e'||x!==r[k]))));
  return{text:txt,_speak:txt,html:v3('count',{list:r.map(x=>x[0]),per:5},'o3','<div class="fb-img">'+r.map(x=>x[0]).join(' ')+'</div>'),
    answers:shuffle([bon].concat(d.slice(0,2))).map(x=>({text:x[0],big:true,correct:x===bon})),
    explain:cap(bon[1])+' est '+(t==='e'?'entre '+r[k-1][1]+' et '+r[k+1][1]:'juste '+(t==='g'?'à gauche ':'à droite ')+deForm(r[k][1]))+'.',_n:3};
}
// Choisir le programme qui mène à la case A
function dansGrille(start,prog){
  let x=start[0],y=start[1],d=0;
  for(const s of prog){if(s[0]==='A')for(let i=0;i<s[1];i++){x+=DIRS[d][0];y+=DIRS[d][1];if(x<0||y<0||x>4||y>4)return null;}else d=(d+(s[0]==='D'?1:3))%4;}
  return x+','+y;
}
function qProgramme(){
  for(let k=0;k<400;k++){
    const start=[rnd(0,4),rnd(2,4)],a=rnd(1,2),b=rnd(1,2),t=pick(['D','G']);
    const prog=[['A',a],[t],['A',b]],fin=dansGrille(start,prog);if(!fin)continue;
    const faux=[[['A',a],[t==='D'?'G':'D'],['A',b]],[['A',3-a],[t],['A',b]],[['A',a],[t],['A',3-b]]].filter(p=>dansGrille(start,p)!==fin).slice(0,2);
    const dit=p=>p.map(s=>s[0]==='A'?'⬆️ '+s[1]:s[0]==='D'?'↻ droite':'↺ gauche').join('  ·  ');
    const cible=fin.split(',').map(Number);
    let g='<div class="grid5">';
    for(let y=0;y<5;y++)for(let x=0;x<5;x++)g+='<div class="g-cell">'+(x===start[0]&&y===start[1]?'<span class="g-start">💜<b>▲</b></span>':x===cible[0]&&y===cible[1]?'<span class="g-lab">A</span>':'')+'</div>';
    return{text:'Quel programme mène Nouki à la case A ?',_speak:'Nouki regarde vers le haut. Quel programme mène Nouki à la case A ?',
      html:'<div class="prog-title">Nouki regarde vers le haut. ⬆️ 2 veut dire « avance de 2 cases ».</div>'+v3('board',{start,prog,labels:[cible]},'g3',g+'</div>'),
      answers:shuffle([prog].concat(faux)).map(p=>({text:dit(p),correct:p===prog})),explain:'Le bon programme : '+dit(prog)+'. Regarde Nouki le suivre !',_n:3};
  }
}

/* ---------- MASCULIN / FÉMININ, SINGULIER / PLURIEL ---------- */
function melangeBins(a,b,n){return shuffle(shuffle(a).slice(0,n).map(x=>Object.assign({k:0},x)).concat(shuffle(b).slice(0,n).map(x=>Object.assign({k:1},x))));}
function qTri(titre,paniers,a,b,explain,n){
  return{text:titre,_speak:titre,answers:[],ui:{type:'tri',paniers,items:melangeBins(a,b,n||3)},explain};
}
function qTriGenre(P,art){
  const pool=nounsUpTo(P).filter(n=>art!=='def'||!isVowelStart(n[0])),f=g=>pool.filter(n=>n[1]===g).map(n=>({t:n[0],e:n[2]}));
  return qTri('Range chaque mot dans le bon panier.',art==='def'?['👦 le','👧 la']:['👦 un','👧 une'],f('m'),f('f'),'Astuce : dis le mot avec les deux petits mots. Un seul sonne juste !');
}
const GN_IL=['Le lapin','Le roi','Mon frère','Le chat noir','Papa','Un robot','Le petit loup','Mon vélo'],
  GN_ELLE=['La poule','La fée','Ma sœur','La petite tortue','Maman','Une vache','La moto','Ma cousine'],
  GN_ILS=['Les lapins','Mes frères','Les garçons','Léo et Tom','Les petits loups','Papa et maman'],
  GN_ELLES=['Les poules','Mes sœurs','Les filles','Lina et Zoé','Les petites fées','Maman et Inès'];
const enT=l=>l.map(t=>({t}));
function qTriPronom(P){
  return P>=5&&Math.random()<.5?qTri('Il y en a plusieurs : on dit ILS ou ELLES ?',['ils','elles'],enT(GN_ILS),enT(GN_ELLES),'« elles » : il n’y a que des filles ou des mots féminins. Sinon, c’est « ils ».')
    :qTri('On dit IL ou ELLE ?',['👦 il','👧 elle'],enT(GN_IL),enT(GN_ELLE),'Mot masculin : « il ». Mot féminin : « elle ».');
}
const PRONOMS=[ // [début, suite, pronom, autres]
  ['Le loup court.','___ a faim.','Il'],['La fée vole.','___ a une baguette.','Elle'],['La poule dort.','___ est fatiguée.','Elle'],
  ['Le robot danse.','___ est rigolo.','Il'],['La tortue avance.','___ est lente.','Elle'],['Le mouton saute.','___ est content.','Il'],
  ['Mon papa rit.','___ lit un album.','Il'],['Ma sœur chante.','___ a une jolie voix.','Elle'],
  ['Les lapins sautent.','___ jouent dans le pré.','Ils',5],['Les poules picorent.','___ mangent du maïs.','Elles',5],
  ['Lina et Zoé rient.','___ sont amies.','Elles',5],['Léo et Lina courent.','___ font la course.','Ils',5],
];
function qPronom(P){
  const p=pick(PRONOMS.filter(x=>P>=5||!x[3])),plur=!!p[3];
  return{text:'Quel petit mot remplace « '+p[0].split(' ').slice(0,/ et /.test(p[0])?3:2).join(' ')+' » ?',sentence:p[0]+' '+p[1],_speak:p[0]+' … '+p[1].replace('___','…'),
    answers:(plur?['Il','Elle','Ils','Elles']:['Il','Elle']).map(t=>({text:t,correct:t===p[2]})),_after:p[0]+' '+p[1].replace('___',p[2]),
    explain:(plur?'Ils sont plusieurs. ':'')+'On dit « '+p[2]+' » parce que c’est '+(p[2][0]==='E'?'féminin.':p[0].includes(' et ')?'un garçon et une fille : « ils » gagne.':'masculin.'),_n:plur?4:2};
}
function qTriNombre(P){
  const ok=nounsUpTo(P).filter(x=>!/(s|x|eau|al)$/.test(x[0])),s=shuffle(ok);
  const a=s.slice(0,5).map(n=>({t:pick([indArt(n[0],n[1]),defArt(n[0],n[1])])})),b=s.slice(5,10).map(n=>({t:pick(['des ','les ','deux '])+n[0]+'s'}));
  return qTri('Un seul ou plusieurs ?',['1️⃣ un seul','🔢 plusieurs'],a,b,'« des », « les », « deux »… et le s à la fin : il y en a plusieurs.');
}
const ETRE_AVOIR=[ // [phrase, bonne réponse, autres, explication]
  ['Le chat ___ noir.','est',['a','sont'],'« est » dit comment il est.'],['La tortue ___ une carapace.','a',['est','ont'],'« a » dit ce qu’elle possède.'],
  ['Les lapins ___ gris.','sont',['est','ont'],'Ils sont plusieurs : « sont ».'],['Les vaches ___ des cornes.','ont',['a','sont'],'Elles sont plusieurs et possèdent : « ont ».'],
  ['Je ___ en CP.','suis',['est','ai'],'Je suis, tu es, il est.'],["J’___ un vélo rouge.",'ai',['a','es'],"J’ai, tu as, il a."],
  ['Tu ___ mon amie.','es',['as','est'],'Je suis, tu es, elle est.'],['Tu ___ un beau dessin.','as',['es','a'],'J’ai, tu as, il a.'],
  ['Nous ___ dans la cour.','sommes',['avons','sont'],'Nous sommes, vous êtes, ils sont.'],['Nous ___ faim.','avons',['sommes','ont'],'Nous avons, vous avez, ils ont.'],
  ['Mon frère ___ sept ans.','a',['est','ai'],'On a un âge : il a sept ans.'],['Les fleurs ___ dans le vase.','sont',['est','ont'],'Elles sont plusieurs : « sont ».'],
];
function qEtreAvoir(){const x=pick(ETRE_AVOIR);return{text:'Quel mot va dans le trou ?',sentence:x[0],_speak:x[0].replace('___','…'),answers:mkAnswers(x[1],x[2],3),_after:x[0].replace('___',x[1]),explain:x[3],_n:3};}

/* ---------- LES PHRASES (J’écris) ---------- */
// « | » sépare les étiquettes. La majuscule et le point donnent le début et la fin.
const PHRASES_ORDRE=[
  ['Le lama|a vu|une olive.',1],['La vache|rumine|sur la rive.',1],['Léo|a|un vélo.',1],['Mamie|va|à la ville.',1],['Le cheval|file|vite.',1],
  ['Papa|boit|un café.',2],['Le|loup|a vu|un mouton.',2],['Le robot|a|un ballon|rond.',2],['La poule|dort|dans|la cabane.',2],['Le canard|va|sur|le lac.',2],
  ['Le lapin|mange|une carotte|dans le jardin.',3],['La reine|a|un chapeau|sur la tête.',3],['Mon frère|joue|avec|son bateau.',3],['Le dauphin|saute|dans|la mer.',3],
  ['Le chien|dort|devant|la maison.',4],['Il neige|sur|le toit|de la maison.',4],['La girafe|mange|les feuilles|de l’arbre.',4],['Le boulanger|fait|du pain|le matin.',4],
  ['L’écureuil|cache|une noisette|sous la feuille.',5],['La grenouille|saute|entre|les deux fleurs.',5],['Le papillon|se pose|sur la fleur|jaune.',5],['Le soleil|brille|au-dessus|de la montagne.',5],
];
function qPhrase(P){
  const cur=PHRASES_ORDRE.filter(x=>x[1]===P),p=pick(Math.random()<.7?cur:PHRASES_ORDRE.filter(x=>x[1]<=P));
  const mots=p[0].split('|');
  return{text:'Remets les étiquettes dans l’ordre pour faire une phrase.',_speak:'Remets les étiquettes dans l’ordre pour faire une phrase.',answers:[],
    ui:{type:'ordre',items:mots,aide:'💡 Majuscule au début, point à la fin.'},_after:mots.join(' '),explain:'« '+mots.join(' ')+' »'};
}
const PONCTU=[['Où est mon chat','?'],['Veux-tu jouer avec moi','?'],['Quel âge as-tu','?'],['Comment vas-tu','?'],['Pourquoi pleures-tu','?'],
  ['Le chat dort sur le lit','.'],['Lina lit un livre','.'],['Il y a une vache dans le pré','.'],['La lune est ronde','.'],['Papa prépare le repas','.'],
  ['Quelle belle surprise','!'],['Comme il est grand','!'],['Attention, ça brûle','!'],['Youpi, on a gagné','!']];
function qPonctuation(){
  const p=pick(PONCTU),nom={'?':'le point d’interrogation','.':'le point','!':'le point d’exclamation'};
  return{text:'Quel point va à la fin ?',sentence:p[0]+' ___',_speak:p[0]+p[1],answers:['.','?','!'].map(t=>({text:t,big:true,correct:t===p[1]})),
    explain:'On met '+nom[p[1]]+' : '+({'?':'on pose une question.','.':'on raconte quelque chose.','!':'on s’exclame, la voix monte.'})[p[1]],_n:3};
}
const ACCORDS=[['La voiture roule.','Les voitures roulent.',['Les voitures roule.','Les voiture roulent.']],['Le chat saute.','Les chats sautent.',['Les chats saute.','Les chat sautent.']],
  ['La poule mange.','Les poules mangent.',['Les poules mange.','Les poule mangent.']],['Le lapin joue.','Les lapins jouent.',['Les lapins joue.','Les lapin jouent.']],['La fille chante.','Les filles chantent.',['Les filles chante.','Les fille chantent.']]];
function qAccordVerbe(){const x=pick(ACCORDS);return{text:'Il y en a plusieurs : quelle phrase est bien écrite ?',sentence:x[0]+' → ?',_speak:'Il y en a plusieurs. Quelle phrase est bien écrite ?',answers:mkAnswers(x[1],x[2],3),explain:'« '+x[1]+' » : un s au nom, « nt » au verbe. On ne les entend pas !',_n:3};}

/* ---------- VOCABULAIRE ---------- */
const ALPHA='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function qAlphabet(){const i=rnd(1,24),ap=Math.random()<.6,r=ALPHA[ap?i+1:i-1];
  return{text:'Quelle lettre vient juste '+(ap?'APRÈS':'AVANT')+' '+ALPHA[i]+' dans l’alphabet ?',_speak:'Quelle lettre vient juste '+(ap?'après':'avant')+' '+ALPHA[i]+' ?',equation:ap?ALPHA[i]+' → ?':'? → '+ALPHA[i],
    answers:mkAnswers(r,[ALPHA[ap?i-1:i+1],ALPHA[(i+4)%26],ALPHA[(i+22)%26]],3),explain:ALPHA.slice(Math.max(0,i-2),i+3).split('').join(' '),_n:3};}
function qAlphaOrdre(P){
  const pool=shuffle(lexUpTo(P).filter(x=>/^[a-z]+$/.test(x.w))),vus=new Set(),m=[];
  for(const x of pool){if(!vus.has(x.w[0])){vus.add(x.w[0]);m.push(x.w);}if(m.length===4)break;}
  m.sort();return{text:'Range ces mots dans l’ordre du dictionnaire.',_speak:'Range ces mots dans l’ordre du dictionnaire.',answers:[],ui:{type:'ordre',items:m,aide:'💡 Regarde la première lettre : A B C D E F…'},explain:m.join(' → ')};
}
const NOMS=['chat','maison','gâteau','fleur','école','ballon','neige','train'],VERBES=['courir','manger','dormir','sauter','chanter','jouer','dessiner','nager'];
function qTriNomVerbe(){return qTri('Nom ou verbe ?',['🧸 un nom','🏃 un verbe'],enT(NOMS),enT(VERBES),'Le verbe dit ce qu’on fait : « je suis en train de… ». Devant un nom, on peut mettre « un » ou « une ».');}
function qTriSon(P){
  const pool=lexUpTo(P),cur=shuffle(PERIOD_SOUNDS[P].concat(P>1?PERIOD_SOUNDS[P-1]:[]));
  for(const s of cur){
    const a=pool.filter(x=>x.sounds.some(y=>y.s===s)),b=pool.filter(x=>!x.sounds.some(y=>y.s===s));
    if(a.length>=3)return qTri('Entends-tu le son ['+sndLabel(s)+'] ?',['👂 oui','🙅 non'],a.map(x=>({t:x.w,e:x.e})),b.map(x=>({t:x.w,e:x.e})),'Dis le mot lentement et écoute bien chaque son.');
  }
}

/* ---------- NOMBRES ET MESURES ---------- */
function qRanger(max,n){
  const s=new Set();while(s.size<n-1)s.add(rnd(1,max));
  // un nombre « miroir » quand c’est possible (23 et 32)
  const mir=[...s].map(x=>x>12&&x%10?Number(String(x%10)+String(Math.floor(x/10))):0).find(x=>x&&x<=max&&!s.has(x));
  s.add(mir||[...Array(max)].map((_,i)=>i+1).find(x=>!s.has(x)&&x>max/2));
  const l=[...s].sort((a,b)=>a-b).map(String);
  return{text:'Range du plus petit au plus grand.',_speak:'Range les nombres du plus petit au plus grand.',answers:[],ui:{type:'ordre',items:l,aide:max>20?'💡 Compare d’abord les dizaines.':''},explain:l.join(' < ')};
}
const CRAYONS=[['rouge','#F2476A'],['bleu','#4FB6F0'],['vert','#2FC99C'],['jaune','#FFB938']];
function crayonsHTML(l,regle){
  const h=l.length*26+(regle?34:8);let s='<svg viewBox="0 0 340 '+h+'" width="100%">';
  l.forEach((c,i)=>{const y=6+i*26,x=10+c.x*25,w=c.n*25;s+='<path d="M'+x+' '+y+'h'+(w-16)+'l16 8l-16 8h-'+(w-16)+'z" fill="'+c.c+'" stroke="#3A2940" stroke-width="1.5"/>';});
  if(regle){const y=h-30;s+='<rect x="4" y="'+y+'" width="332" height="26" rx="4" fill="#FFF0C2" stroke="#3A2940"/>';for(let i=0;i<=12;i++)s+='<path d="M'+(10+i*25)+' '+y+'v8" stroke="#3A2940"/><text x="'+(10+i*25)+'" y="'+(y+21)+'" font-size="11" text-anchor="middle">'+i+'</text>';}
  return v3('crayons',{l,regle:regle?1:0},'cr3',s+'</svg>');
}
function qPlusLong(decale){
  const c=shuffle(CRAYONS).slice(0,3),ns=shuffle([3,4,5,6,7,8]).slice(0,3),long=Math.random()<.6;
  const l=c.map((x,i)=>({n:ns[i],x:decale?rnd(0,4):0,c:x[1]})),v=long?Math.max(...ns):Math.min(...ns),b=ns.indexOf(v);
  const t='Quel crayon est le plus '+(long?'LONG':'COURT')+' ?';
  return{text:t,_speak:t.toLowerCase(),html:crayonsHTML(l),answers:c.map((x,i)=>({text:'le '+x[0],correct:i===b})),
    explain:'C’est le crayon '+c[b][0]+'.'+(decale?' Attention : on regarde toute la longueur, pas seulement le bout !':''),_n:3};
}
function qMesurer(){const n=rnd(3,11),c=pick(CRAYONS);
  return numQ({text:'Combien de centimètres mesure ce crayon ?',html:crayonsHTML([{n,x:0,c:c[1]}],true),res:n,distr:[n+1,n-1,n+2],n:3,explain:'Le crayon part de 0 et va jusqu’à '+n+' : il mesure '+n+' cm.'});}
const PESER=[['🍎','la pomme'],['🎁','le cadeau'],['🧸','l’ours en peluche'],['⚽','le ballon'],['🦆','le canard'],['🍄','le champignon'],['🐢','la tortue']];
function balance(a,b,lourd){ // lourd : -1 = a, 1 = b
  const t=lourd*9;return v3('balance',{a:a[0],b:b[0],p:lourd},'bal3','<svg viewBox="0 0 220 120" width="100%"><path d="M110 40v62M78 104h64" stroke="#8F6BF2" stroke-width="8" stroke-linecap="round"/><g transform="rotate('+t+' 110 40)"><path d="M36 40h148" stroke="#8F6BF2" stroke-width="7" stroke-linecap="round"/><text x="40" y="34" font-size="34" text-anchor="middle">'+a[0]+'</text><text x="180" y="34" font-size="34" text-anchor="middle">'+b[0]+'</text></g></svg>');
}
function qBalance(){
  const [a,b]=shuffle(PESER),l=pick([-1,1]),dem=Math.random()<.65?'LOURD':'LÉGER',bon=(dem==='LOURD')===(l<0)?a:b;
  return{text:'Quel objet est le plus '+dem+' ?',_speak:'Quel objet est le plus '+dem.toLowerCase()+' ?',html:balance(a,b,l),
    answers:[a,b].map(x=>({text:x[0]+' '+x[1],correct:x===bon})),explain:'La balance descend du côté le plus lourd.',_n:2};
}
function qBalance3(){ // a > b et b > c
  const [a,b,c]=shuffle(PESER),dem=pick(['LOURD','LÉGER']),bon=dem==='LOURD'?a:c;
  return{text:'Quel objet est le plus '+dem+' des trois ?',_speak:'Regarde les deux balances. Quel objet est le plus '+dem.toLowerCase()+' des trois ?',
    html:'<div class="deux-bal">'+balance(a,b,-1)+balance(c,b,1)+'</div>',answers:shuffle([a,b,c]).map(x=>({text:x[0]+' '+x[1],correct:x===bon})),
    explain:cap(a[1])+' est plus lourd que '+b[1]+', et '+b[1]+' est plus lourd que '+c[1]+'.',_n:3};
}
// Comparer la valeur, pas le nombre de pièces
function qPlusArgent(){
  const mk=v=>v.slice().sort((a,b)=>b-a),petit=mk([...Array(rnd(3,5))].map(()=>pick([1,2]))),gros=mk(pick([[10],[10,1],[10,2],[10,5]]));
  const som=l=>l.reduce((a,b)=>a+b,0);if(som(petit)===som(gros))return qPlusArgent();
  const d=shuffle([petit,gros]),b=som(d[0])>som(d[1])?0:1,dit=l=>l.map(x=>MONEY.find(m=>m[0]===x)[1]).join('  ');
  return{text:'Dans quel porte-monnaie y a-t-il le plus d’argent ?',_speak:'Dans quel porte-monnaie y a-t-il le plus d’argent ?',
    answers:d.map((l,i)=>({html:'<div class="bourse">'+v3('money',l,'m3',dit(l))+'</div>',correct:i===b})),_n:2,
    explain:d.map(l=>l.join(' + ')+(l.length>1?' = '+som(l):'')+' €').join(' et ')+'. On compte la valeur, pas le nombre de pièces !'};
}
