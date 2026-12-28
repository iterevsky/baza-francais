'use strict';
try{history.scrollRestoration='manual'}catch{}
window.addEventListener('popstate',ev=>{
 if(ev.state?.tag!==bookStamp)return
 bookBack=ev.state;go(bookBack.route,true);bookBack=null
})
root.addEventListener('toggle',e=>{
 if((screen==='dict'&&e.target.closest('.tileII')||screen==='guide'&&e.target.matches('.ac-card'))&&e.target.open)aidPageBook(bookPage?.n)
},true)
root.addEventListener('click',e=>{
 if(screen==='dict'&&e.target.closest('.tileII .audio'))aidPageBook(bookPage?.n)
},true)
state.log210??=[];state.recent210??=[];state.work210??={}
// У введения есть своя ссылка. Закладка урока при этом остаётся на месте.
const introLink = /^#intro(?:-([1-6]))?$/.exec(location.hash)
if(introLink)screen='pre'+(introLink[1]||'1')
save();render(true);saveHistoryBook()
