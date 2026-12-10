/**
 * Marca-texto dentro da mensagem em HTML.
 *
 * A mensagem roda num quadro isolado (sem acesso aos dados do app), então
 * este script vai junto com ela e conversa com o app só por mensagens:
 *  - avisa que está pronto (`hub-marks-ready`) e recebe as marcas salvas;
 *  - ao escolher uma cor sobre o texto selecionado, desenha a marca e manda
 *    o trecho para o app guardar (`hub-mark-add`);
 *  - ao tocar numa marca, deixa trocar a cor ou apagar.
 *
 * A marca é achada pelo texto, não pela posição: o Modo Púlpito monta os
 * tópicos depois de abrir, e um observador repõe as marcas quando a página é
 * desenhada de novo.
 */

const COLORS: Record<string, string> = {
  amarelo: '#ffe066',
  verde: '#b9efa6',
  azul: '#b5d8ff',
  rosa: '#ffc4dd',
};

const LABELS: Record<string, string> = {
  amarelo: 'Amarelo',
  verde: 'Verde',
  azul: 'Azul',
  rosa: 'Rosa',
};

const SCRIPT = `(function(){
var C=${JSON.stringify(COLORS)},L=${JSON.stringify(LABELS)},marks={},bar=null,saved=null,editing=null,busy=false,obs=null,timer=0;
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,TEMPLATE:1,SELECT:1,OPTION:1,BUTTON:1};
function send(m){try{parent.postMessage(m,"*")}catch(_){}}
function texts(){var out=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){for(var p=n.parentNode;p&&p!==document.body;p=p.parentNode){if(SKIP[p.nodeName]||p.id==="hub-mk-bar")return 2;}return 1;}}),n,pos=0;
while(n=w.nextNode()){out.push({n:n,s:pos});pos+=n.data.length;}return out;}
function full(list){return list.map(function(t){return t.n.data}).join("");}
function score(a,b){var i=0;while(i<a.length&&i<b.length&&a[a.length-1-i]===b[b.length-1-i])i++;return i;}
function lead(a,b){var i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i;}
function locate(m,list,all){var best=-1,bs=-1,i=all.indexOf(m.quote);
while(i>=0){var sc=score(all.slice(Math.max(0,i-64),i),m.prefix||"")+lead(all.slice(i+m.quote.length,i+m.quote.length+64),m.suffix||"")-Math.min(20,Math.abs(i-(m.start||0))/500);
if(sc>bs){bs=sc;best=i;}i=all.indexOf(m.quote,i+1);}return best;}
function wrap(m,list,at){var end=at+m.quote.length;
for(var k=0;k<list.length;k++){var t=list[k],a=t.s,b=a+t.n.data.length;if(b<=at||a>=end)continue;
var node=t.n,from=Math.max(0,at-a),to=Math.min(node.data.length,end-a);if(!node.data.slice(from,to).trim())continue;
if(to<node.data.length)node.splitText(to);if(from>0)node=node.splitText(from);
var sp=document.createElement("span");sp.className="hub-mk";sp.dataset.mk=m.id;sp.style.background=C[m.color]||C.amarelo;
node.parentNode.insertBefore(sp,node);sp.appendChild(node);}}
function present(id){return !!document.querySelector('span.hub-mk[data-mk="'+id+'"]');}
function paint(){busy=true;if(obs)obs.disconnect();try{var miss=Object.keys(marks).filter(function(id){return !present(id)});
for(var j=0;j<miss.length;j++){var list=texts(),all=full(list),m=marks[miss[j]],at=locate(m,list,all);if(at>=0)wrap(m,list,at);}}
finally{watch();busy=false;}}
function unwrap(id){document.querySelectorAll('span.hub-mk[data-mk="'+id+'"]').forEach(function(sp){var p=sp.parentNode;while(sp.firstChild)p.insertBefore(sp.firstChild,sp);p.removeChild(sp);p.normalize();});}
function watch(){if(!obs)obs=new MutationObserver(function(){if(busy)return;clearTimeout(timer);timer=setTimeout(paint,250);});obs.observe(document.body,{childList:true,subtree:true});}
function makeBar(){bar=document.createElement("div");bar.id="hub-mk-bar";bar.setAttribute("role","toolbar");bar.setAttribute("aria-label","Marca-texto");
bar.innerHTML=Object.keys(C).map(function(c){return '<button type="button" data-c="'+c+'" aria-label="Marcar de '+L[c].toLowerCase()+'" title="'+L[c]+'" style="background:'+C[c]+'"></button>'}).join("")+'<button type="button" class="hub-mk-del" data-del="1">Apagar</button>';
bar.addEventListener("pointerdown",function(e){e.preventDefault()});bar.addEventListener("mousedown",function(e){e.preventDefault()});
bar.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;e.stopPropagation();
if(b.dataset.del){if(editing){unwrap(editing);delete marks[editing];send({type:"hub-mark-del",id:editing});}hide();return;}
var c=b.dataset.c;if(editing){marks[editing].color=c;document.querySelectorAll('span.hub-mk[data-mk="'+editing+'"]').forEach(function(sp){sp.style.background=C[c]});send({type:"hub-mark-color",id:editing,color:c});hide();return;}
if(saved)create(saved,c);hide();try{getSelection().removeAllRanges()}catch(_){}});
document.documentElement.appendChild(bar);}
function place(rect){if(!bar)makeBar();bar.style.display="flex";var h=bar.offsetHeight||56,w=bar.offsetWidth||260,vh=innerHeight,vw=innerWidth;
var top=rect.bottom+10;if(top+h>vh-8)top=Math.max(8,rect.top-h-10);var left=Math.min(Math.max(8,rect.left+rect.width/2-w/2),vw-w-8);
bar.style.top=top+"px";bar.style.left=Math.max(8,left)+"px";}
function hide(){if(bar)bar.style.display="none";saved=null;editing=null;}
function create(r,color){var list=texts(),s=-1,e=-1;
for(var k=0;k<list.length;k++){var t=list[k];if(!r.intersectsNode(t.n))continue;var a=t.n===r.startContainer?r.startOffset:0,b=t.n===r.endContainer?r.endOffset:t.n.data.length;if(b<=a)continue;if(s<0)s=t.s+a;e=t.s+b;}
if(s<0)return;var all=full(list);while(s<e&&/\\s/.test(all[s]))s++;while(e>s&&/\\s/.test(all[e-1]))e--;if(e-s<1)return;
// o dedo raramente para no limite da palavra: completa a palavra cortada
var W=/[\\p{L}\\p{N}]/u;while(s>0&&W.test(all[s-1]))s--;while(e<all.length&&W.test(all[e]))e++;
var m={id:"mk"+Date.now().toString(36)+Math.random().toString(36).slice(2,10),quote:all.slice(s,e),prefix:all.slice(Math.max(0,s-48),s),suffix:all.slice(e,e+48),start:s,color:color};
marks[m.id]=m;busy=true;if(obs)obs.disconnect();try{wrap(m,list,s)}finally{watch();busy=false;}send({type:"hub-mark-add",mark:m});}
function selRange(){var s=getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;var r=s.getRangeAt(0);if(!r.toString().trim())return null;
if(bar&&bar.contains(r.commonAncestorContainer))return null;if(!document.body.contains(r.commonAncestorContainer))return null;return r;}
var st=0;document.addEventListener("selectionchange",function(){clearTimeout(st);st=setTimeout(function(){var r=selRange();if(!r){if(!editing)hide();return;}
editing=null;saved=r.cloneRange();var rc=r.getBoundingClientRect();place(rc);if(bar)bar.classList.remove("is-edit");},180);});
document.addEventListener("click",function(e){var sp=e.target.closest&&e.target.closest("span.hub-mk");if(!sp){if(bar&&!bar.contains(e.target)&&editing)hide();return;}
var s=getSelection();if(s&&!s.isCollapsed)return;e.stopPropagation();editing=sp.dataset.mk;saved=null;place(sp.getBoundingClientRect());bar.classList.add("is-edit");},true);
addEventListener("scroll",function(){if(!bar||bar.style.display==="none")return;if(editing)hide();else if(saved)place(saved.getBoundingClientRect());},true);
addEventListener("message",function(e){var d=e.data;if(e.source!==parent||!d||d.type!=="hub-marks"||!Array.isArray(d.marks))return;
d.marks.forEach(function(m){if(m&&typeof m.id==="string"&&typeof m.quote==="string")marks[m.id]=m;});paint();});
function ready(){watch();send({type:"hub-marks-ready"});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ready);else ready();
})();`;

const STYLE =
  '<style>' +
  'span.hub-mk{color:#1b1b1b!important;border-radius:2px;box-decoration-break:clone;-webkit-box-decoration-break:clone;-webkit-print-color-adjust:exact;print-color-adjust:exact;cursor:pointer}' +
  'span.hub-mk *{color:inherit!important}' +
  '#hub-mk-bar{position:fixed;z-index:2147483647;display:none;gap:6px;align-items:center;padding:6px;border-radius:999px;background:#202326;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 14px/1 system-ui,sans-serif}' +
  '#hub-mk-bar button{width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.85);cursor:pointer;padding:0}' +
  '#hub-mk-bar button:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
  '#hub-mk-bar .hub-mk-del{display:none;width:auto;border-radius:999px;padding:0 16px;background:transparent;color:#fff;border-color:rgba(255,255,255,.35)}' +
  '#hub-mk-bar.is-edit .hub-mk-del{display:block}' +
  '@media print{#hub-mk-bar{display:none!important}}' +
  '</style>';

/** Trecho a pôr antes de `</body>` da mensagem. */
export const HTML_MARK_BRIDGE = `${STYLE}<script>${SCRIPT}<\/script>`;
