// Plain-text user content is rendered through textContent or Hono escaping, never HTML.
export const clientScript = String.raw`
(()=>{'use strict';let config;const widgets=new WeakMap();
let header=document.getElementById('reader-header');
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
    header.querySelector('.account-language summary').focus();
  });
}
function signInCallbacks(){
  const account=header?.dataset.accountPath||'/community/account';
  const callbackURL=document.getElementById('login-panel')?.dataset.returnTo||account;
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
async function api(path,method='GET',data){const r=await fetch(path,{method,credentials:'same-origin',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});let result;try{result=await r.json();}catch{throw Error('The service is unavailable.');}if(!r.ok)throw Error(result.error?.message||result.error||result.message||'Request failed.');return result;}
function status(form,message){let n=form.querySelector('[role=status]');if(!n){n=el('p');n.setAttribute('role','status');form.append(n);}n.textContent=message;}
function token(form){const w=widgets.get(form);return w!==undefined&&window.turnstile?window.turnstile.getResponse(w):'';}
function reset(form){const w=widgets.get(form);if(w!==undefined&&window.turnstile)window.turnstile.reset(w);}
function renderSpam(box,form){
const fail=()=>{status(form,'The anti-spam check could not load. Retry the check below; your text stays in this form.');if(form.querySelector('[data-spam-retry]'))return;const retry=el('button','Retry anti-spam check');retry.type='button';retry.dataset.spamRetry='true';retry.onclick=()=>{reset(form);status(form,'Checking again. If it still fails, keep a copy of your text and try later.');};box.after(retry);};
try{widgets.set(form,window.turnstile.render(box,{sitekey:config.turnstileSiteKey,theme:'light',size:'compact','error-callback':fail,callback:()=>{form.querySelector('[data-spam-retry]')?.remove();status(form,'Anti-spam check completed.');}}));}catch{fail();}
}
async function initialize(){
const notice=document.getElementById('auth-notice');
if(new URLSearchParams(location.search).has('error')&&notice){notice.hidden=false;notice.textContent='This sign-in link or attempt is no longer valid. Request a new link or try Google again.';}
try{config=await api('/api/config');}catch{const n=document.getElementById('login-status');if(n)n.textContent='Sign-in is temporarily unavailable. You can still read the guides and conversations.';return;}
let attempts=0;const wait=setInterval(()=>{attempts++;if(window.turnstile){clearInterval(wait);for(const box of document.querySelectorAll('.spam-check')){if(!config.turnstileSiteKey)continue;const form=box.closest('form');renderSpam(box,form);}}else if(attempts>40){clearInterval(wait);const n=document.getElementById('login-status');if(n)n.textContent='The anti-spam check could not load. You can try Google to sign in or reload this page.';}},250);
const emailSubmit=document.querySelector('form[data-action=email] button[type=submit]');if(emailSubmit)emailSubmit.disabled=!config.email;
const google=document.getElementById('google-login');if(google){google.disabled=!config.google;google.onclick=async()=>{google.disabled=true;try{const r=await api('/api/auth/sign-in/social','POST',{provider:'google',...signInCallbacks()});if(r.url&&new URL(r.url).protocol==='https:')location.assign(r.url);else throw Error('Google login is unavailable.');}catch(e){document.getElementById('login-status').textContent=e.message;google.disabled=!config.google;}};}
try{const me=await api('/api/me');if(signout)notifyAccountChange();const login=document.getElementById('login-panel');if(login)login.hidden=true;document.querySelectorAll('[data-member-only]').forEach(n=>n.hidden=false);const member=document.getElementById('member-status');if(member){member.hidden=false;member.textContent='Signed in as '+me.name+'.';if(me.admin){const link=el('a',' Review contributions');link.href='/community/moderation';member.append(link);}}await account();if(document.getElementById('moderation-queue'))await moderation();}catch{/* Public reading remains available. */}}
for(const form of document.querySelectorAll('form[data-action]'))form.addEventListener('submit',async e=>{e.preventDefault();const submit=form.querySelector('button[type=submit],button:not([type])');if(submit)submit.disabled=true;const d=Object.fromEntries(new FormData(form));try{const action=form.dataset.action;if(action==='email'){await api('/api/auth/sign-in/magic-link','POST',{email:d.email,...signInCallbacks(),turnstileToken:token(form)});status(form,'If the address is eligible, check your email for a link valid for five minutes.');}else if(action==='contribution'){await api('/api/contributions','POST',{...d,turnstileToken:token(form)});status(form,'Received for review. It will appear after moderation.');form.reset();}else if(action==='report'){await api('/api/reports','POST',{...d,turnstileToken:token(form)});status(form,'Report received for review.');}else if(action==='profile'){await api('/api/me','PATCH',d);status(form,'Display name updated.');}else if(action==='plan'){await api('/api/plans','POST',{title:d.title,data:{notes:d.notes}});status(form,'Private plan saved.');await account();}else if(action==='delete-account'){await api('/api/account','DELETE',d);status(form,'Account deleted. All sessions and private plans were removed.');leaveAccount();}}catch(e){status(form,e.message);}finally{reset(form);if(submit)submit.disabled=false;}});
document.querySelectorAll('[data-like]').forEach(button=>button.onclick=async()=>{try{await api('/api/reactions/'+encodeURIComponent(button.dataset.like),'PUT',{});button.textContent='Marked helpful';button.disabled=true;}catch(e){button.textContent=e.message;}});
const signout=document.getElementById('sign-out');if(signout)signout.onclick=async()=>{try{await api('/api/auth/sign-out','POST',{});leaveAccount();}catch(e){signout.textContent=e.message;}};
function button(label,fn){const b=el('button',label);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){const n=el('p',e.message);n.setAttribute('role','status');b.after(n);}finally{b.disabled=false;}};return b;}
async function account(){const list=document.getElementById('my-contributions');if(list){const {items}=await api('/api/my-contributions');list.replaceChildren();for(const i of items){const card=el('article');card.className='panel';card.append(el('h3',i.title||'Reply'),el('p',i.body),el('small','Status: '+i.status));card.append(button('Delete contribution',async()=>{if(!confirm('Delete this contribution?'))return;await api('/api/contributions/'+i.id,'DELETE',{});await account();}));const details=el('details'),summary=el('summary','Edit and resubmit for review'),form=el('form');const title=el('input');title.value=i.title;title.maxLength=140;title.minLength=i.kind==='comment'?0:8;title.required=i.kind!=='comment';title.setAttribute('aria-label','Title');const content=el('textarea');content.value=i.body;content.maxLength=5000;content.minLength=10;content.required=true;const label=el('label','Message');label.append(content);const check=el('div');const submit=el('button','Resubmit');submit.type='submit';form.append(title,label,check,submit);details.append(summary,form);card.append(details);list.append(card);if(window.turnstile&&config.turnstileSiteKey)renderSpam(check,form);form.onsubmit=async e=>{e.preventDefault();try{await api('/api/contributions/'+i.id,'PATCH',{title:title.value,body:content.value,turnstileToken:token(form)});status(form,'Edit received for review.');reset(form);}catch(e){status(form,e.message);}};}if(!items.length)list.append(el('p','No contributions yet.'));}
const plans=document.getElementById('my-plans');if(plans){const {items}=await api('/api/plans');plans.replaceChildren();for(const p of items){const card=el('article');card.className='panel';card.append(el('h3',p.title));try{const data=JSON.parse(p.data);const stops=Array.isArray(data.items)?data.items:[];card.append(el('p',stops.length+' stops · private account copy'+(data.startDate?' · starts '+data.startDate:'')));if(stops.length){const list=el('ol');for(const stop of stops){const item=el('li','Day '+stop.day+(stop.time?' · '+stop.time:'')+' · '+stop.place);list.append(item);}const details=el('details');details.append(el('summary','View trip stops'),list);card.append(details);}if(typeof data.notes==='string'&&data.notes){const details=el('details'),notes=el('p',data.notes);notes.className='preserve';details.append(el('summary','View private notes'),notes);card.append(details);}}catch{card.append(el('p','This saved plan needs recovery. Its original data has been preserved.'));}const open=el('a','Open in itinerary editor / review sharing');open.href='/tools/itinerary#account-plan='+encodeURIComponent(p.id);card.append(open);card.append(button('Revoke all public links',async()=>{await api('/api/plans/'+p.id+'/share','DELETE',{});card.append(el('p','Public links revoked.'));}),button('Delete plan',async()=>{if(!confirm('Delete this private plan and all its shared links?'))return;await api('/api/plans/'+p.id,'DELETE',{});await account();}));plans.append(card);}if(!items.length)plans.append(el('p','No private plans yet. Create a board in the itinerary editor or save notes below.'));}}
async function moderation(){const root=document.getElementById('moderation-queue');const data=await api('/api/moderation');root.replaceChildren();for(const i of data.pending){const card=el('article');card.className='panel';card.append(el('h2',i.title||'Reply'),el('p',i.body),el('small',i.status+' · '+(i.name||'Former traveler')));const label=el('label','Reason for decision'),reason=el('textarea');reason.minLength=5;reason.maxLength=500;label.append(reason);const index=el('input');index.type='checkbox';index.style.width='auto';const indexLabel=el('label','Substantial verified conversation: allow indexing');indexLabel.prepend(index);card.append(label,indexLabel);for(const action of ['publish','hide','restore','delete'])card.append(button(action,async()=>{await api('/api/moderation/'+i.id,'POST',{action,reason:reason.value,indexable:index.checked});await moderation();}));if(i.profile_id)card.append(button('Block author',async()=>{await api('/api/moderation/profiles/'+i.profile_id,'POST',{blocked:true,reason:reason.value});card.append(el('p','Author blocked.'));}));root.append(card);}root.append(el('h2','Open reports'));for(const r of data.reports){const card=el('article');card.className='panel';const link=el('a','Open reported conversation');link.href='/community/posts/'+r.contribution_id;card.append(link,el('p',r.reason));const reason=el('textarea');reason.placeholder='Moderation reason';card.append(reason,button('Hide reported contribution',async()=>{await api('/api/moderation/'+r.contribution_id,'POST',{action:'hide',reason:reason.value,indexable:false});await moderation();}));root.append(card);}if(!data.pending.length&&!data.reports.length)root.append(el('p','No pending reviews or reports.'));}
initialize();})();`;
