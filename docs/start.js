'use strict';
try{history.scrollRestoration='manual'}catch{}
// После обновления прежние записи истории имеют другой bookStamp.
// Для введения канонический адрес остаётся доступен без старого снимка.
function introRoute(){
 const match=/^#intro(?:-([1-8]))?$/.exec(location.hash)
 return match?'pre'+(match[1]||'1'):null
}
function followIntroLink(){
 const route=introRoute()
 if(route&&screen!==route){
  go(route,true)
  saveHistoryBook()
 }
}
window.addEventListener('popstate',ev=>{
 if(ev.state?.tag!==bookStamp){
  if(introRoute())followIntroLink()
  else if(/^pre[1-8]$/.test(screen)&&!location.hash){
   go('home',true)
   saveHistoryBook()
  }
  return
 }
 bookBack=ev.state;go(bookBack.route,true);bookBack=null
})
window.addEventListener('hashchange',followIntroLink)
root.addEventListener('toggle',e=>{
 if((screen==='dict'&&e.target.closest('.tileII')||screen==='guide'&&e.target.matches('.ac-card'))&&e.target.open)aidPageBook(bookPage?.n)
},true)
root.addEventListener('click',e=>{
 if(screen==='dict'&&e.target.closest('.tileII .audio'))aidPageBook(bookPage?.n)
},true)
state.log210??=[];state.recent210??=[];state.work210??={}
// У введения есть своя ссылка. Закладка урока при этом остаётся на месте.
screen=introRoute()||'home'
startProgress();render(true);saveHistoryBook()
