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
 const meta=document.getElementById("theme-color");if(meta)meta.setAttribute("content",t==="light"?"#f5f4ed":"#111210");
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
