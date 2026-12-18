(function(){
var S=window.STORE,C=window.CATALOG||[];
var CATS={WP:"Penapis air",AP:"Penapis udara",WD:"Mesin basuh",REF:"Peti sejuk",AC:"Penyaman udara",TV:"TV"};
var fmt=function(n){return "RM"+Number(n).toLocaleString("en-MY")};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};

// Pelan promosi 88% OFF (bayaran sementara) dikecualikan supaya harga "dari" tidak mengelirukan.
// Satu kad bagi setiap model+warna/saiz; kumpul semua pelan berbayaran bulanan (t>0) merentas jenis servis.
var map={};
C.forEach(function(r){
  var k=r.cat+"|"+r.model+"|"+(r.colour||"");
  var m=map[k]=map[k]||{cat:r.cat,model:r.model,colour:r.colour||"",opts:[]};
  Object.keys(r.plans).forEach(function(id){var p=r.plans[id];if(p.t>0&&p.p>0&&!/^q88/.test(id))m.opts.push({svc:r.service,plan:p.l,t:p.t,p:p.p});});
  if(r.plans.outright)m.outright=Math.min(m.outright||1e12,r.plans.outright.p);
});
var items=Object.keys(map).map(function(k){return map[k]}).filter(function(m){return m.opts.length});
items.forEach(function(m){m.min=Math.min.apply(null,m.opts.map(function(o){return o.p}))});

var st={cat:"ALL",q:"",ten:0};
var $=function(id){return document.getElementById(id)};

function wa(text){
  var n=(S.whatsapp||"").replace(/\D/g,"");
  return "https://wa.me/"+n+"?text="+encodeURIComponent(text);
}
function ask(m){return "Salam "+S.agent+", saya berminat dengan LG Subscribe "+(m?CATS[m.cat]+" model "+m.model+(m.colour?" ("+m.colour+")":"")+". Boleh terangkan pelan dan harga?":"dan nak tahu lebih lanjut.");}

function chips(){
  var present=Object.keys(CATS).filter(function(c){return items.some(function(m){return m.cat===c})});
  var all=[["ALL","Semua"]].concat(present.map(function(c){return [c,CATS[c]]}));
  $("chips").innerHTML=all.map(function(a){return '<button class="chip" role="tab" data-c="'+a[0]+'" aria-selected="'+(st.cat===a[0])+'">'+a[1]+'</button>'}).join("");
}
function list(){
  return items.filter(function(m){
    if(st.cat!=="ALL"&&m.cat!==st.cat)return false;
    if(st.q&&(m.model+" "+m.colour).toLowerCase().indexOf(st.q)<0)return false;
    if(st.ten&&!m.opts.some(function(o){return o.t===st.ten}))return false;
    return true;
  }).map(function(m){
    var o=m.opts.filter(function(x){return !st.ten||x.t===st.ten});
    return {m:m,from:Math.min.apply(null,o.map(function(x){return x.p}))};
  }).sort(function(a,b){return a.from-b.from});
}
function render(){
  var L=list();
  $("count").textContent=L.length+" model dijumpai";
  $("grid").innerHTML=L.length?L.map(function(x,i){var m=x.m;return '<article class="card"><span class="tag">'+CATS[m.cat]+'</span><h3>'+esc(m.model)+'</h3><div class="meta">'+(m.colour?esc(m.colour)+" · ":"")+m.opts.length+' pilihan pelan</div><div class="price"><small>dari </small>'+fmt(x.from)+'<small> / bulan</small></div><div class="row"><button class="btn ghost" data-i="'+items.indexOf(m)+'">Butiran</button><a class="btn" target="_blank" rel="noopener" href="'+wa(ask(m))+'">Tanya</a></div></article>'}).join(""):'<p class="empty">Tiada model sepadan. Cuba kategori lain atau kosongkan carian.</p>';
}
function detail(m){
  var rows=m.opts.slice().sort(function(a,b){return a.p-b.p}).map(function(o){return "<tr><td>"+esc(o.svc)+"</td><td>"+esc(o.plan)+"</td><td>"+fmt(o.p)+"/bln</td></tr>"}).join("");
  $("dbody").innerHTML='<p class="eyebrow">'+CATS[m.cat]+'</p><h2 style="font-size:24px">'+esc(m.model)+'</h2><p class="note">'+(m.colour?esc(m.colour)+" · ":"")+'Anggaran harga bulanan. Sahkan dengan ejen.'+(m.outright?" Tunai (Outright) dari "+fmt(m.outright)+".":"")+'</p><div class="tblwrap"><table><thead><tr><th>Servis</th><th>Pelan</th><th>Bulanan</th></tr></thead><tbody>'+rows+'</tbody></table></div><p><a class="btn" target="_blank" rel="noopener" href="'+wa(ask(m))+'">Tanya ejen tentang model ini</a></p>';
  $("dlg").showModal();
}

document.addEventListener("click",function(e){
  var c=e.target.closest(".chip");if(c){st.cat=c.dataset.c;chips();render();return}
  var b=e.target.closest("[data-i]");if(b){detail(items[+b.dataset.i])}
  if(e.target===$("dlg"))$("dlg").close();
});
$("q").addEventListener("input",function(e){st.q=e.target.value.trim().toLowerCase();render()});
$("ten").addEventListener("change",function(e){st.ten=+e.target.value;render()});

$("agentLine").innerHTML='<span class="role">'+esc(S.role)+' · </span>'+esc(S.agent);
$("who").textContent=S.agent+" — "+S.role+". Melayani "+S.area+". Balas pada waktu bekerja.";
document.querySelectorAll("[data-wa]").forEach(function(a){a.href=wa(ask(null));if(a.id==="waMain"||a.classList.contains("btn"))a.target="_blank";a.rel="noopener"});
$("mail").href="mailto:"+S.email+"?subject="+encodeURIComponent("Pertanyaan LG Subscribe");
$("sModels").textContent=items.length;
$("sCats").textContent=new Set(items.map(function(m){return m.cat})).size;
$("sFrom").textContent=items.length?fmt(Math.min.apply(null,items.map(function(m){return m.min}))):"–";
var root=document.documentElement,mq=matchMedia("(prefers-color-scheme:dark)");
function cur(){return root.dataset.theme||(mq.matches?"dark":"light")}
function paint(){var d=cur()==="dark",b=$("theme");b.textContent=d?"\u2600":"\u263E";b.setAttribute("aria-pressed",d);b.title=d?"Tukar ke mod cerah":"Tukar ke mod gelap"}
$("theme").addEventListener("click",function(){var n=cur()==="dark"?"light":"dark";root.dataset.theme=n;try{localStorage.setItem("theme",n)}catch(e){}paint()});
mq.addEventListener("change",paint);
paint();chips();render();
})();
