let timer:number|undefined
export function welcome(automatic=false){
 const dialog=document.getElementById('vt-intro') as HTMLDialogElement|null
 if(!dialog||dialog.open||typeof dialog.showModal!=='function')return
 if(automatic&&localStorage.getItem('scpt:intro')==='off')return
 const still=localStorage.getItem('scpt:quiet')==='1'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 dialog.classList.toggle('vt-still',!!still)
 const clear=()=>{window.clearTimeout(timer);timer=undefined}
 clear()
 const finish=()=>{clear();dialog.close()}
 dialog.onclose=clear
 dialog.onclick=finish
 dialog.showModal()
 timer=window.setTimeout(finish,still&&automatic?1050:2650)
}
