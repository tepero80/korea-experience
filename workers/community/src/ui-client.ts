import { LANGUAGES, EDITION_ORDER } from '../../../lib/i18n';
import { PRIVATE_PLAN_SIZE_ERROR } from '../../../lib/itinerary';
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
// Keep the comparison tag in memory for this document only. It cannot authorize a request.
const signout=document.getElementById('sign-out');
const memberStatus=document.getElementById('member-status');
const loginPanel=document.getElementById('login-panel');
const sessionStatus=document.getElementById('account-session-message');
const recheck=document.getElementById('account-recheck');
const sessionHeader='X-Account-Session';
const changedCode='ACCOUNT_SESSION_CHANGED';
let currentSession, checking=false, closed=false, checkId=0, signedName;
function showPrivate(show){
  if(memberStatus)memberStatus.hidden=!show;
  document.querySelectorAll('[data-member-only]').forEach(n=>n.hidden=!show);
}
function checkMessage(key,canRetry=false){
  if(sessionStatus){
    sessionStatus.hidden=!key;
    if(key)label(sessionStatus,key);
  }
  if(recheck)recheck.hidden=!canRetry;
}
function closePrivate(){
  if(closed)return;
  closed=true;
  checkId++;
  currentSession=undefined;
  signedName=undefined;
  showPrivate(false);
  if(memberStatus)memberStatus.replaceChildren();
  if(loginPanel){
    loginPanel.hidden=true;
    loginPanel.querySelector('form')?.reset();
  }
  for(const panel of document.querySelectorAll('[data-member-only]')){
    for(const form of panel.querySelectorAll('form')){
      form.reset();
      removeCheck(form);
    }
    panel.replaceChildren();
  }
  checkMessage('sessionChanged',true);
}

async function api(path,method='GET',data){
  const bound=signout&&path!=='/api/config'&&!path.startsWith('/api/auth/sign-in/');
  const expected=bound?currentSession:null;
  if(bound&&(!expected||checking||closed))throw Error('Recheck sign-in.');
  const headers=data?{'Content-Type':'application/json'}:{};
  if(expected)headers[sessionHeader]=expected;
  const r=await fetch(path,{method,credentials:'same-origin',headers,body:data?JSON.stringify(data):undefined});
  let result;
  try{result=await r.json()}catch{result=null}
  if(bound&&(closed||expected!==currentSession))throw Error('Request no longer current.');
  if(!r.ok){
    const failure=Error(result?.error?.message||result?.error||result?.message||'Request failed.');
    failure.status=r.status;
    failure.code=result?.code;
    failure.path=path;
    if(bound&&(result?.code===changedCode || (r.status===401&&failure.message!==${JSON.stringify(accountErrors.freshLogin)})))closePrivate();
    throw failure;
  }
  if(!result)throw Error('The service is unavailable.');
  return result;
}
function failureKey(e){
  if(e.code==='CONTRIBUTION_CHANGED')return 'editConflict';
  if(e.path==='/api/plans'&&(e.status===413||e.message===${JSON.stringify(PRIVATE_PLAN_SIZE_ERROR)}))return 'planTooLarge';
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
function token(form){
  const state=widgets.get(form);
  if(!state?.verified||state.id===undefined||!window.turnstile)return '';
  try{return window.turnstile.getResponse(state.id)||''}catch{return ''}
}
function removeCheck(form){
  const state=widgets.get(form);
  if(!state)return;
  clearInterval(state.timer);
  widgets.delete(form);
  if(state.id!==undefined)try{window.turnstile?.remove(state.id)}catch{}
}
function reset(form){
  const state=widgets.get(form);
  if(!state||state.id===undefined)return;
  state.verified=false;
  label(state.message,'checking');
  try{window.turnstile.reset(state.id)}catch{
    state.id=undefined;
    state.fail();
  }
}
function renderSpam(box,form){
  if(widgets.has(form))return;
  const message=el('p','');
  message.setAttribute('aria-live','polite');
  box.after(message);
  const state={message,verified:false};
  widgets.set(form,state);
  const fail=(key='spamFail')=>{
    state.verified=false;
    label(message,key);
    if(form.querySelector('[data-spam-retry]'))return;
    const retry=word('button','spamRetry');
    retry.type='button';
    retry.dataset.spamRetry='true';
    retry.onclick=()=>{state.id===undefined?start():reset(form)};
    message.after(retry);
  };
  state.fail=fail;
  function mount(){
    if(!window.turnstile||state.id!==undefined||!widgets.has(form))return;
    clearInterval(state.timer);
    try{
      state.id=window.turnstile.render(box,{
        sitekey:config.turnstileSiteKey,theme:'light',size:'compact',
        'error-callback':()=>fail(),
        'expired-callback':()=>fail('verifyFirst'),
        callback:value=>{
          if(!value)return fail('verifyFirst');
          state.verified=true;
          form.querySelector('[data-spam-retry]')?.remove();
          label(message,'checked');
        }
      });
      if(state.id===undefined)fail();
    }catch{fail()}
  }
  function start(){
    clearInterval(state.timer);
    if(!config.turnstileSiteKey)return fail('spamUnavailable');
    label(message,'checking');
    if(window.turnstile)return mount();
    let attempts=0;
    state.timer=setInterval(()=>{
      if(window.turnstile)mount();
      else if(++attempts>40){clearInterval(state.timer);fail('spamUnavailable')}
    },250);
  }
  start();
}
function checkResponse(form){
  const response=token(form);
  if(response)return response;
  const state=widgets.get(form);
  if(state&&state.id!==undefined)label(state.message,'verifyFirst');
  return '';
}
function pauseAccount(){
  checkId++;
  checking=true;
  showPrivate(false);
}
async function verifyAccount(){
  if(closed)return;
  const id=++checkId;
  const previous=currentSession;
  if(signout){
    if(document.hidden){pauseAccount();return}
    checking=true;
    showPrivate(false);
    if(previous)checkMessage('checkingSession');
  }
  try{
    const response=await fetch('/api/me',{
      credentials:'same-origin',cache:'no-store',
      headers:previous?{[sessionHeader]:previous}:{},
    });
    const me=response.ok?await response.json():null;
    if(id!==checkId)return;
    if(response.status===409&&signout)return closePrivate();
    if(!response.ok&&response.status!==401)throw Error();
    const tag=me&&signout?response.headers.get(sessionHeader):null;
    if(me&&signout&&!/^[a-f0-9]{64}$/.test(tag||''))throw Error();
    if(previous!==undefined&&previous!==tag)return closePrivate();
    currentSession=tag;
    checking=false;
    checkMessage(null);
    if(loginPanel)loginPanel.hidden=!!me;
    if(!me)return;
    showPrivate(true);
    if(previous===tag&&signout)return;
    if(signout)notifyAccountChange();
    if(memberStatus){
      signedName=word('span','signedIn',{name:me.name});
      memberStatus.append(signedName);
      if(me.admin){
        const link=word('a','moderate');
        link.href='/community/moderation';
        memberStatus.append(' ',link);
      }
    }
    await account();
    if(document.getElementById('moderation-queue'))await moderation();
  }catch{
    if(id!==checkId||!signout)return;
    showPrivate(false);
    checkMessage('recheckFailed',true);
  }
}
function watchAccount(){
  if(!signout)return;
  if(recheck)recheck.onclick=()=>closed?location.replace(header.dataset.accountPath):verifyAccount();
  window.addEventListener('storage',e=>{if(e.key==='ke-account-change'||e.key===null)void verifyAccount()});
  window.addEventListener('focus',verifyAccount);
  window.addEventListener('pagehide',pauseAccount);
  window.addEventListener('pageshow',e=>{if(e.persisted)void verifyAccount()});
  document.addEventListener('visibilitychange',()=>document.hidden?pauseAccount():verifyAccount());
  try{
    const channel=new BroadcastChannel('ke-account-change');
    channel.onmessage=verifyAccount;
  }catch{/* Storage events and foreground checks remain available. */}
}
function submittedEdition(){
  return document.getElementById('login-panel')?.dataset.ordinary==='true'?language():undefined;
}
async function initialize(){
  const notice=document.getElementById('auth-notice');
  const signInError=new URLSearchParams(location.search).get('error');
  if(signInError!==null&&notice){
    notice.hidden=false;
    label(notice,['expired','EXPIRED_TOKEN','TOKEN_EXPIRED'].includes(signInError)?'expired':'signInFailed');
  }
  const loginStatus=document.getElementById('login-status');
  try{config=await api('/api/config')}catch{label(loginStatus,'unavailable');return}
  for(const box of document.querySelectorAll('.spam-check'))renderSpam(box,box.closest('form'));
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
  watchAccount();
  await verifyAccount();
}

for(const form of document.querySelectorAll('form[data-action]'))form.addEventListener('submit',async e=>{
  e.preventDefault();
  const submit=form.querySelector('button[type=submit],button:not([type])');
  if(submit?.disabled)return;
  const action=form.dataset.action;
  const needsCheck=['email','contribution','report'].includes(action);
  const verified=needsCheck?checkResponse(form):'';
  if(needsCheck&&!verified)return;
  if(submit)submit.disabled=true;
  const d=Object.fromEntries(new FormData(form));
  const result=feedback(form);
  try{
    if(action==='email'){
      const notice=document.getElementById('auth-notice');
      if(notice)notice.hidden=true;
      const submitted=submittedEdition();
      label(result,'sending',undefined,submitted);
      await api('/api/auth/sign-in/magic-link','POST',{email:d.email,...signInCallbacks(),turnstileToken:verified});
      label(result,'sent',undefined,submitted);
    }else if(action==='contribution'){
      await api('/api/contributions','POST',{...d,turnstileToken:verified});
      result.textContent='Received for review. It will appear after moderation.';form.reset();
    }else if(action==='report'){
      await api('/api/reports','POST',{...d,turnstileToken:verified});
      result.textContent='Report received for review.';
    }else if(action==='profile'){
      await api('/api/me','PATCH',d);
      if(signedName)label(signedName,'signedIn',{name:d.name.trim()});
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
const listRequests=new WeakMap();
async function loadList(id,path,empty,append){
  const list=document.getElementById(id);
  if(!list||closed)return;
  const revision=Symbol();
  listRequests.set(list,revision);
  const current=()=>!closed&&listRequests.get(list)===revision;
  try{
    const {items}=await api(path);
    if(!current())return;
    if(!Array.isArray(items))throw Error();
    list.replaceChildren();
    for(const item of items)append(list,item);
    if(!items.length)list.append(word('p',empty));
  }catch{
    if(current())list.replaceChildren(word('p','unavailableList'));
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
  const remove=action('deletePost',async()=>{
    if(!confirm(t('confirmPost')))return;
    await api('/api/contributions/'+i.id,'DELETE',{});
    removeCheck(form);
    card.remove();
    if(!list.childElementCount)list.append(word('p','emptyPosts'));
  });
  card.append(remove);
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
  check.className='spam-check';
  details.addEventListener('toggle',()=>{
    if(details.open&&details.isConnected)renderSpam(check,form);
  });
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled||remove.disabled)return;
    const verified=checkResponse(form);
    if(!verified)return;
    submit.disabled=true;
    remove.disabled=true;
    try{
      await api('/api/contributions/'+i.id,'PATCH',{title:title.value,body:content.value,turnstileToken:verified});
      label(feedback(form),'submitted');label(card.querySelector('small'),'pending');reset(form);
    }catch(e){errorText(feedback(form),e)}finally{submit.disabled=false;remove.disabled=false}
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
    await loadPlans();
  }));
  list.append(card);
}
async function moderation(){const root=document.getElementById('moderation-queue');const data=await api('/api/moderation');root.replaceChildren();for(const i of data.pending){const card=el('article');card.className='panel';card.append(el('h2',i.title||'Reply'),el('p',i.body),el('small',i.status+' · '+(i.name||'Former traveler')));const label=el('label','Reason for decision'),reason=el('textarea');reason.minLength=5;reason.maxLength=500;label.append(reason);const index=el('input');index.type='checkbox';index.style.width='auto';const indexLabel=el('label','Substantial verified conversation: allow indexing');indexLabel.prepend(index);card.append(label,indexLabel);for(const action of ['publish','hide','restore','delete'])card.append(button(action,async()=>{await api('/api/moderation/'+i.id,'POST',{action,reason:reason.value,indexable:index.checked});await moderation();}));if(i.profile_id)card.append(button('Block author',async()=>{await api('/api/moderation/profiles/'+i.profile_id,'POST',{blocked:true,reason:reason.value});card.append(el('p','Author blocked.'));}));root.append(card);}root.append(el('h2','Open reports'));for(const r of data.reports){const card=el('article');card.className='panel';const link=el('a','Open reported conversation');link.href='/community/posts/'+r.contribution_id;card.append(link,el('p',r.reason));const reason=el('textarea');reason.placeholder='Moderation reason';card.append(reason,button('Hide reported contribution',async()=>{await api('/api/moderation/'+r.contribution_id,'POST',{action:'hide',reason:reason.value,indexable:false});await moderation();}));root.append(card);}if(!data.pending.length&&!data.reports.length)root.append(el('p','No pending reviews or reports.'));}
initialize();})();`;
}
export const clientScript = readerScript(false);
export const accountClientScript = readerScript(true);
