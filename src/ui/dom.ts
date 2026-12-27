export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
export const inp=(id:string)=>$<HTMLInputElement>(id);
export const val=(id:string)=>inp(id).value;
export const set=(id:string,v:string)=>{$(id).textContent=v};
export const disabled=(id:string,v:boolean)=>{($<HTMLButtonElement>(id)).disabled=v};

let toastTimer=0,toastMsg="";
export function hideToast(){clearTimeout(toastTimer);toastTimer=0;toastMsg="";set("toast-text","");$("toast").hidden=true}
export function scheduleToast(){clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{if($("toast").matches(":hover")||$("toast").contains(document.activeElement)){scheduleToast();return}hideToast()},4000)}
export function toast(s:string){toastMsg=s;set("toast-text",s);$("toast").hidden=!s;if(s)scheduleToast();else clearTimeout(toastTimer)}

export const click=(id:string,fn:()=>unknown)=>$(id).addEventListener("click",async()=>{try{await fn()}catch(e){toast(String(e))}});

export function bindToastEvents(){
 click("toast-close",hideToast);
 $("toast").addEventListener("pointerleave",()=>{if(toastMsg)scheduleToast()});
 $("toast").addEventListener("focusout",()=>{if(toastMsg)scheduleToast()});
}

export function applyTheme(t:"dark"|"light"){
 document.documentElement.dataset.theme=t;
 set("theme",t==="light"?"☾":"☼");
 $("theme").setAttribute("aria-label",t==="light"?"Tema gelap":"Tema cerah");
 const meta=document.getElementById("theme-color");if(meta)meta.setAttribute("content",t==="light"?"#f6f5f0":"#0b0b0a");
 try{localStorage.setItem("pandai-theme",t)}catch{}
}
export function initTheme(){
 try{const savedTheme=localStorage.getItem("pandai-theme");if(savedTheme==="light"||savedTheme==="dark")applyTheme(savedTheme)}catch{}
}
export function toggleTheme(){applyTheme(document.documentElement.dataset.theme==="light"?"dark":"light")}

export function svgEl(tag:string,a:Record<string,string>){
 const v=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [k,x]of Object.entries(a))v.setAttribute(k,x);
 return v;
}

export function makeButton(text:string,fn:()=>unknown,cls=""){
 const b=document.createElement("button");
 b.textContent=text;
 if(cls)b.className=cls;
 b.onclick=async()=>{try{await fn()}catch(e){toast(String(e))}};
 return b;
}

export function download(name:string,t:string){
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([t],{type:"text/plain;charset=utf-8"}));
 a.download=name;
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

export function askText(title:string,label:string,initialValue=""):Promise<string|null>{
 return new Promise(resolve=>{
  const dlg=document.createElement("dialog");
  dlg.className="app-dialog";
  const form=document.createElement("form");
  form.method="dialog";
  const h=document.createElement("h2");h.textContent=title;
  const lbl=document.createElement("label");lbl.textContent=label;
  const input=document.createElement("input");input.type="text";input.value=initialValue;
  lbl.append(input);
  const acts=document.createElement("div");acts.className="action-row";
  const cancel=document.createElement("button");cancel.type="button";cancel.className="outline";cancel.textContent="Batal";
  const ok=document.createElement("button");ok.type="submit";ok.className="primary";ok.textContent="Simpan";
  acts.append(cancel,ok);
  form.append(h,lbl,acts);
  dlg.append(form);
  let settled=false;
  const done=(v:string|null)=>{if(settled)return;settled=true;dlg.close();dlg.remove();resolve(v)};
  cancel.addEventListener("click",()=>done(null));
  dlg.addEventListener("cancel",e=>{e.preventDefault();done(null)});
  form.addEventListener("submit",e=>{e.preventDefault();done(input.value)});
  document.body.append(dlg);
  dlg.showModal();
  input.focus();
  input.select();
 });
}

export function askChoice(title:string,options:readonly string[],initialIndex=0):Promise<number|null>{
 return new Promise(resolve=>{
  const dlg=document.createElement("dialog");
  dlg.className="app-dialog";
  const form=document.createElement("form");
  form.method="dialog";
  const h=document.createElement("h2");h.textContent=title;
  const sel=document.createElement("select");
  options.forEach((opt,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=opt;sel.append(o)});
  sel.value=String(Math.max(0,Math.min(options.length-1,initialIndex)));
  const acts=document.createElement("div");acts.className="action-row";
  const cancel=document.createElement("button");cancel.type="button";cancel.className="outline";cancel.textContent="Batal";
  const ok=document.createElement("button");ok.type="submit";ok.className="primary";ok.textContent="Pilih";
  acts.append(cancel,ok);
  form.append(h,sel,acts);
  dlg.append(form);
  let settled=false;
  const done=(v:number|null)=>{if(settled)return;settled=true;dlg.close();dlg.remove();resolve(v)};
  cancel.addEventListener("click",()=>done(null));
  dlg.addEventListener("cancel",e=>{e.preventDefault();done(null)});
  form.addEventListener("submit",e=>{e.preventDefault();done(Number(sel.value))});
  document.body.append(dlg);
  dlg.showModal();
  sel.focus();
 });
}
