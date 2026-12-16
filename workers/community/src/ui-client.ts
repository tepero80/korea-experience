import { LANGUAGES, EDITION_ORDER } from '../../../lib/i18n';
import { accountErrors, accountRows } from './account-copy';

const languageLabels = Object.fromEntries(EDITION_ORDER.map((key) => [key, LANGUAGES[key].label]));

// The script contains public copy only. Member fields remain text in the active document.
function readerScript(localized: boolean) {
  const rows = localized
    ? accountRows
    : Object.fromEntries(Object.entries(accountRows).map(([key, values]) => [key, [values[0]]]));
  return String.raw`
(()=>{'use strict';
let config;
const widgets = new WeakMap();
let header = document.getElementById('reader-header');
const words = ${JSON.stringify(rows)};
const languageNames = ${JSON.stringify(languageLabels)};
const order = ${JSON.stringify(EDITION_ORDER)};
const args = new WeakMap();
function language() {
  return header?.dataset.edition || 'en';
}
function t(key,values={}) {
  const row=words[key];
  return (row[order.indexOf(language())] || row[0]).replace(/\{(\w+)\}/g, (match,k)=>Object.hasOwn(values,k)?String(values[k]):match);
}
function message(key,values,submitted){
  const note=submitted&&submitted!==language()?' '+t('requestLanguage',{language:languageNames[submitted]}):'';
  return t(key,values)+note;
}
function label(n,key,values,submitted){
  if(!n) return;
  if(n.dataset)n.dataset.accountLabel=key;
  args.set(n,{values,submitted});
  n.textContent=message(key,values,submitted);
}
function word(tag,key,values){
  const node=el(tag,'');
  label(node,key,values);
  return node;
}
function editorLink(node){
  const prefix=language()==='en'?'':'/'+language();
  node.href=prefix+'/tools/itinerary'+node.hash;
}
function relabel(){
  if(!header.dataset.edition)return;
  document.documentElement.lang=header.lang;
  document.title=t('title')+' | Korea Experience';
  for(const node of document.querySelectorAll('[data-account-label]')){
    const {values,submitted}=args.get(node)||{};
    node.textContent=message(node.dataset.accountLabel,values,submitted);
  }
  for(const node of document.querySelectorAll('[data-account-aria]')){
    node.setAttribute('aria-label',t(node.dataset.accountAria));
  }
  for(const node of document.querySelectorAll('a[data-policy]')){
    node.search=language()==='en'?'':'?lang='+language();
  }
  for(const node of document.querySelectorAll('a[data-editor]'))editorLink(node);
}
if(header){
  const closeOutside=event=>{
    const menu=header.querySelector('details[open]');
    if(menu&&!menu.contains(event.target))menu.open=false;
  };
  document.addEventListener('pointerdown',closeOutside);
  document.addEventListener('focusin',closeOutside);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!header.contains(event.target))return;
    const menu=header.querySelector('details[open]');
    if(menu){menu.open=false;menu.querySelector('summary').focus();}
  });
  const editions=Array.from(document.querySelectorAll('template[data-account-language]'));
  if(editions.length)document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest('.account-language a');
    if(!link)return;
    const path=link.getAttribute('href');
    const template=editions.find(t=>t.content.firstElementChild.dataset.accountPath===path);
    if(!template)return;
    event.preventDefault();
    history.replaceState(null,'',path);
    const next=template.content.firstElementChild;
    header.querySelector('.account-language').open=false;
    header.replaceWith(next);
    template.content.append(header);
    header=next;
    relabel();
    header.querySelector('.account-language summary').focus();
  });
}
function signInCallbacks(){
  const account=header?.dataset.accountPath||'/community/account';
  const panel=document.getElementById('login-panel');
  const callbackURL=panel?.dataset.ordinary==='true'?account:(panel?.dataset.returnTo||account);
  const errorCallbackURL=account+(account.includes('?')?'&':'?')+'returnTo='+encodeURIComponent(callbackURL);
  return {callbackURL,newUserCallbackURL:callbackURL,errorCallbackURL};
}
function notifyAccountChange(){
  const key='ke-account-change';
  try{localStorage.setItem(key,String(Date.now()));}
  catch{
    try{
      const channel=new BroadcastChannel(key);
      channel.postMessage(null);
      channel.close();
    }catch{/* Storage and messaging may both be unavailable. */}
  }
}
function leaveAccount(){
  notifyAccountChange();
  location.assign(document.getElementById('reader-saved')?.pathname||'/saved');
}
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
async function api(path,method='GET',data){
  const r=await fetch(path,{method,credentials:'same-origin',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
  let result;
  try{result=await r.json()}catch{throw Error('The service is unavailable.')}
  if(!r.ok){
    const failure=Error(result.error?.message||result.error||result.message||'Request failed.');
    failure.status=r.status;
    throw failure;
  }
  return result;
}
function failureKey(e){
  if(e.message===${JSON.stringify(accountErrors.full)})return 'full';
  if(e.message===${JSON.stringify(accountErrors.freshLogin)})return 'freshLogin';
  if(e.status===429)return 'slowDown';
  if(e.status===401)return 'signInAgain';
  if(e.status===400&&/anti-spam/i.test(e.message))return 'verifyFirst';
  if(e.status>=500||!e.status)return 'network';
  return 'failed';
}
function errorText(node,e){
  if(!node)return;
  if(header?.dataset.edition)label(node,failureKey(e));
  else node.textContent=e.message;
}
function feedback(form) {
  let n=form.querySelector('[role=status]');
  if(!n){n=el('p','');n.setAttribute('role','status');form.append(n)}
  return n;
}
function token(form){const w=widgets.get(form);return w!==undefined&&window.turnstile?window.turnstile.getResponse(w):'';}
function reset(form){const w=widgets.get(form);if(w!==undefined&&window.turnstile)window.turnstile.reset(w);}
function renderSpam(box,form){
  const message=el('p','');
  message.setAttribute('aria-live','polite');
  box.after(message);
  const fail=()=>{
    label(message,'spamFail');
    if(form.querySelector('[data-spam-retry]'))return;
    const retry=word('button','spamRetry');
    retry.type='button';retry.dataset.spamRetry='true';
    retry.onclick=()=>{reset(form);label(message,'checking')};
    message.after(retry);
  };
  try{
    widgets.set(form,window.turnstile.render(box,{
      sitekey:config.turnstileSiteKey,theme:'light',size:'compact','error-callback':fail,
      callback:()=>{form.querySelector('[data-spam-retry]')?.remove();label(message,'checked')}
    }));
  }catch{fail()}
}
function submittedEdition(){
  return document.getElementById('login-panel')?.dataset.ordinary==='true'?language():undefined;
}
async function initialize(){
  const notice=document.getElementById('auth-notice');
  if(new URLSearchParams(location.search).has('error')&&notice){notice.hidden=false;label(notice,'expired')}
  const loginStatus=document.getElementById('login-status');
  try{config=await api('/api/config')}catch{label(loginStatus,'unavailable');return}
  let attempts=0;
  const wait=setInterval(()=>{
    attempts++;
    if(window.turnstile){
      clearInterval(wait);
      for(const box of document.querySelectorAll('.spam-check')){
        if(config.turnstileSiteKey)renderSpam(box,box.closest('form'));
      }
    }else if(attempts>40){clearInterval(wait);label(loginStatus,'spamUnavailable')}
  },250);
  const emailSubmit=document.querySelector('form[data-action=email] button[type=submit]');
  if(emailSubmit)emailSubmit.disabled=!config.email;
  const google=document.getElementById('google-login');
  if(google){
    google.disabled=!config.google;
    google.onclick=async()=>{
      if(google.disabled)return;
      google.disabled=true;
      if(notice)notice.hidden=true;
      label(loginStatus,'opening',undefined,submittedEdition());
      try{
        const result=await api('/api/auth/sign-in/social','POST',{provider:'google',...signInCallbacks()});
        if(result.url&&new URL(result.url).protocol==='https:')location.assign(result.url);
        else throw Error('Google login is unavailable.');
      }catch(e){errorText(loginStatus,e);google.disabled=!config.google}
    };
  }
  try{
    const me=await api('/api/me');
    if(signout)notifyAccountChange();
    const login=document.getElementById('login-panel');
    if(login)login.hidden=true;
    document.querySelectorAll('[data-member-only]').forEach(n=>n.hidden=false);
    const member=document.getElementById('member-status');
    if(member){
      member.hidden=false;
      member.append(word('span','signedIn',{name:me.name}));
      if(me.admin){
        const link=word('a','moderate');
        link.href='/community/moderation';
        member.append(' ',link);
      }
    }
    await account();
    if(document.getElementById('moderation-queue'))await moderation();
  }catch{/* Public reading remains available. */}
}

for(const form of document.querySelectorAll('form[data-action]'))form.addEventListener('submit',async e=>{
  e.preventDefault();
  const submit=form.querySelector('button[type=submit],button:not([type])');
  if(submit?.disabled)return;
  if(submit)submit.disabled=true;
  const d=Object.fromEntries(new FormData(form));
  const action=form.dataset.action;
  const result=feedback(form);
  try{
    if(action==='email'){
      const notice=document.getElementById('auth-notice');
      if(notice)notice.hidden=true;
      const submitted=submittedEdition();
      label(result,'sending',undefined,submitted);
      await api('/api/auth/sign-in/magic-link','POST',{email:d.email,...signInCallbacks(),turnstileToken:token(form)});
      label(result,'sent',undefined,submitted);
    }else if(action==='contribution'){
      await api('/api/contributions','POST',{...d,turnstileToken:token(form)});
      result.textContent='Received for review. It will appear after moderation.';form.reset();
    }else if(action==='report'){
      await api('/api/reports','POST',{...d,turnstileToken:token(form)});
      result.textContent='Report received for review.';
    }else if(action==='profile'){
      await api('/api/me','PATCH',d);
      label(result,'nameSaved');
    }else if(action==='plan'){
      await api('/api/plans','POST',{title:d.title,data:{notes:d.notes}});
      label(result,'planSaved');
      await loadPlans();
    }else if(action==='delete-account'){
      await api('/api/account','DELETE',d);
      label(result,'deleted');
      leaveAccount();
    }
  }catch(e){errorText(result,e)}finally{reset(form);if(submit)submit.disabled=false}
});
document.querySelectorAll('[data-like]').forEach(button=>button.onclick=async()=>{try{await api('/api/reactions/'+encodeURIComponent(button.dataset.like),'PUT',{});button.textContent='Marked helpful';button.disabled=true;}catch(e){button.textContent=e.message;}});
const signout=document.getElementById('sign-out');
if(signout)signout.onclick=async()=>{
  if(signout.disabled)return;
  signout.disabled=true;
  try{await api('/api/auth/sign-out','POST',{});leaveAccount()}
  catch(e){errorText(document.getElementById('sign-out-status')||signout,e)}
  finally{signout.disabled=false}
};
function button(caption,fn){
  const b=el('button',caption);
  b.type='button';
  b.onclick=async()=>{
    if(b.disabled)return;
    b.disabled=true;
    try{await fn()}catch(e){const n=el('p','');errorText(n,e);n.setAttribute('role','status');b.after(n)}
    finally{b.disabled=false}
  };
  return b;
}
function action(key,fn){
  const node=button('',fn);
  label(node,key);
  return node;
}
async function loadList(id,path,empty,append){
  const list=document.getElementById(id);
  if(!list)return;
  try{
    const {items}=await api(path);
    if(!Array.isArray(items))throw Error();
    list.replaceChildren();
    for(const item of items)append(list,item);
    if(!items.length)list.append(word('p',empty));
  }catch{
    list.replaceChildren(word('p','unavailableList'));
  }
}
function loadPosts(){
  return loadList('my-contributions','/api/my-contributions','emptyPosts',appendPost);
}
function loadPlans(){
  return loadList('my-plans','/api/plans','emptyPlans',appendPlan);
}
function account(){
  return Promise.all([loadPosts(),loadPlans()]);
}
function appendPost(list,i){
  const card=el('article','');card.className='panel';
  const state=['pending','published','hidden'].includes(i.status)?i.status:'statusUnknown';
  card.append(i.title?el('h3',i.title):word('h3','reply'),el('p',i.body),word('small',state));
  card.append(action('deletePost',async()=>{
    if(!confirm(t('confirmPost')))return;
    await api('/api/contributions/'+i.id,'DELETE',{});
    card.remove();
    if(!list.childElementCount)list.append(word('p','emptyPosts'));
  }));
  const details=el('details',''),form=el('form','');
  const title=el('input','');
  title.value=i.title||'';title.maxLength=140;title.minLength=i.kind==='comment'?0:8;title.required=i.kind!=='comment';
  title.dataset.accountAria='postTitle';title.setAttribute('aria-label',t('postTitle'));
  const content=el('textarea','');content.value=i.body;content.maxLength=5000;content.minLength=10;content.required=true;
  const field=el('label','');field.append(word('span','body'),content);
  const check=el('div',''),submit=word('button','submit');submit.type='submit';
  const titleField=el('label','');
  titleField.append(word('span','postTitle'),title);
  form.append(titleField,field,check,submit);
  details.append(word('summary','edit'),form);card.append(details);list.append(card);
  if(window.turnstile&&config.turnstileSiteKey)renderSpam(check,form);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    try{
      await api('/api/contributions/'+i.id,'PATCH',{title:title.value,body:content.value,turnstileToken:token(form)});
      label(feedback(form),'submitted');label(card.querySelector('small'),'pending');reset(form);
    }catch(e){errorText(feedback(form),e)}finally{submit.disabled=false}
  };
}
function appendPlan(list,p){
  const card=el('article','');card.className='panel';
  card.append(el('h3',p.title));
  try{
    const data=JSON.parse(p.data);
    if(!data || (!Array.isArray(data.items)&&typeof data.notes!=='string'))throw Error();
    const stops=Array.isArray(data.items)?data.items:[];
    const summary=el('p','');
    summary.append(word('span','privateStops',{count:stops.length}));
    if(data.startDate)summary.append(' · ',word('span','starts',{date:data.startDate}));
    card.append(summary);
    if(stops.length){
      const places=el('ol','');
      for(const stop of stops){
        const item=el('li','');
        item.append(word('span','day',{day:stop.day}),stop.time?' · '+stop.time:'',' · '+stop.place);
        places.append(item);
      }
      const details=el('details','');details.append(word('summary','viewStops'),places);card.append(details);
    }
    if(typeof data.notes==='string'&&data.notes){
      const details=el('details',''),notes=el('p',data.notes);notes.className='preserve';
      details.append(word('summary','viewNotes'),notes);card.append(details);
    }
  }catch{card.append(word('p','planRecovery'))}
  const open=word('a','openEditor');
  open.dataset.editor='';
  open.href='/tools/itinerary#account-plan='+encodeURIComponent(p.id);
  editorLink(open);
  card.append(open);
  card.append(action('revoke',async()=>{
    await api('/api/plans/'+p.id+'/share','DELETE',{});
    card.append(word('p','revoked'));
  }),action('deletePlan',async()=>{
    if(!confirm(t('confirmPlan')))return;
    await api('/api/plans/'+p.id,'DELETE',{});
    card.remove();
    if(!list.childElementCount)list.append(word('p','emptyPlans'));
  }));
  list.append(card);
}
async function moderation(){const root=document.getElementById('moderation-queue');const data=await api('/api/moderation');root.replaceChildren();for(const i of data.pending){const card=el('article');card.className='panel';card.append(el('h2',i.title||'Reply'),el('p',i.body),el('small',i.status+' · '+(i.name||'Former traveler')));const label=el('label','Reason for decision'),reason=el('textarea');reason.minLength=5;reason.maxLength=500;label.append(reason);const index=el('input');index.type='checkbox';index.style.width='auto';const indexLabel=el('label','Substantial verified conversation: allow indexing');indexLabel.prepend(index);card.append(label,indexLabel);for(const action of ['publish','hide','restore','delete'])card.append(button(action,async()=>{await api('/api/moderation/'+i.id,'POST',{action,reason:reason.value,indexable:index.checked});await moderation();}));if(i.profile_id)card.append(button('Block author',async()=>{await api('/api/moderation/profiles/'+i.profile_id,'POST',{blocked:true,reason:reason.value});card.append(el('p','Author blocked.'));}));root.append(card);}root.append(el('h2','Open reports'));for(const r of data.reports){const card=el('article');card.className='panel';const link=el('a','Open reported conversation');link.href='/community/posts/'+r.contribution_id;card.append(link,el('p',r.reason));const reason=el('textarea');reason.placeholder='Moderation reason';card.append(reason,button('Hide reported contribution',async()=>{await api('/api/moderation/'+r.contribution_id,'POST',{action:'hide',reason:reason.value,indexable:false});await moderation();}));root.append(card);}if(!data.pending.length&&!data.reports.length)root.append(el('p','No pending reviews or reports.'));}
initialize();})();`;
}
export const clientScript = readerScript(false);
export const accountClientScript = readerScript(true);
