// 電子報訂閱寫入阿珀 GAS（ntx-newsletter/gas），Email 存在綁定的 Google 試算表
const SUBSCRIBE_URL='https://script.google.com/macros/s/AKfycbyBMBnTeTAfdOAKg1o_4JjUktfDdIWb-Ckq7Lzu_xuw8PHTlXYaHgSGTOlElEDIBesz/exec';
const filterButtons=[...document.querySelectorAll('.filter')];
const topics=[...document.querySelectorAll('.topic')];
const search=document.querySelector('#search');
const results=document.querySelector('#results');
const empty=document.querySelector('#empty');
let current='all';
function update(){
  const q=search.value.trim().toLocaleLowerCase();
  let entries=0,sections=0;
  topics.forEach(topic=>{
    const topicMatch=current==='all'||topic.dataset.topic===current;
    const label=topic.querySelector('.topic-label').textContent.toLocaleLowerCase();
    let shown=0;
    topic.querySelectorAll('.entry').forEach(entry=>{
      const match=topicMatch&&(!q||label.includes(q)||entry.textContent.toLocaleLowerCase().includes(q));
      entry.hidden=!match;
      if(match){entries++;shown++;}
    });
    topic.hidden=!shown;
    if(shown)sections++;
  });
  results.textContent='共 '+entries+' 篇觀點 · '+sections+' 個專題';
  empty.hidden=entries!==0;
}
filterButtons.forEach(btn=>btn.addEventListener('click',()=>{
  current=btn.dataset.filter;
  filterButtons.forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});
  update();
}));
search.addEventListener('input',update);
document.querySelector('#reset').addEventListener('click',()=>{
  search.value='';filterButtons[0].click();search.focus();
});
const dialog=document.querySelector('#lightbox'), preview=document.querySelector('#lightbox-image'), download=document.querySelector('#download');
document.querySelectorAll('.zoomable').forEach(btn=>btn.addEventListener('click',()=>{
  preview.src=btn.dataset.image;
  preview.alt=btn.querySelector('img').alt;
  download.href=btn.dataset.image;
  download.download=btn.dataset.image.split('/').pop();
  dialog.showModal();
}));
document.querySelector('#close').addEventListener('click',()=>dialog.close());
document.querySelector('#dismiss').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
const subscription=document.querySelector('#subscribe-form');
const subscribeStatus=document.querySelector('#subscribe-status');
const subscribeSubmit=document.querySelector('#subscribe-submit');
if(subscription){
  subscription.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!subscription.reportValidity())return;
    subscribeSubmit.disabled=true;subscribeSubmit.textContent='訂閱中…';
    subscribeStatus.textContent='';subscribeStatus.classList.remove('error');
    try{
      const res=await fetch(SUBSCRIBE_URL,{method:'POST',body:JSON.stringify({email:subscription.email.value,consent:subscription.consent.checked,website:subscription.website.value})});
      const result=await res.json().catch(()=>({}));
      if(!res.ok||!result.ok)throw new Error(result.message||'目前無法完成訂閱，請稍後再試。');
      subscribeStatus.textContent=result.message;subscription.reset();
    }catch(e){subscribeStatus.classList.add('error');subscribeStatus.textContent=e.message||'目前無法完成訂閱，請稍後再試。';}
    finally{subscribeSubmit.disabled=false;subscribeSubmit.textContent='免費訂閱';}
  });
}
