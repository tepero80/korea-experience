import { designSystem } from './design-system.generated';
// The public, owned font origin also serves the separate staging Worker.
export const communityStyles =
  designSystem.replaceAll("url('/fonts/", "url('https://koreaexperience.com/fonts/") +
  `
*{box-sizing:border-box}body{margin:0}header,footer,main{width:min(1040px,calc(100% - 40px));margin:auto}main{padding:36px 0 72px;min-height:65vh}header{width:min(1440px,90.4%);min-height:82px;display:flex;align-items:center;gap:12px;position:relative;border-bottom:1px solid var(--post-blue)}header nav{display:flex;gap:16px;align-items:center}header nav a{font:700 15px/1.3 var(--font-display);min-height:44px;display:flex;align-items:center;text-decoration:none;color:var(--post-blue)}header nav a:hover{color:var(--post-red);text-decoration:underline}h1{font-size:clamp(32px,4vw,52px);line-height:1.15;max-width:900px;margin:20px 0 28px}h2{font-size:26px;line-height:1.35}h3{font-size:21px;line-height:1.4}a{color:var(--ke-amber);text-decoration:underline;text-underline-offset:3px}button,input,select,textarea{font:inherit}button{background:var(--ke-amber);color:#fff;border:1px solid var(--ke-amber);border-radius:40px;padding:11px 18px;min-height:46px;cursor:pointer;margin:5px 10px 5px 0;line-height:1.4}button:hover{background:var(--post-deep)}button:disabled{opacity:.6;cursor:not-allowed}input,textarea,select{display:block;padding:12px;width:100%;max-width:700px;border:1px solid #a9c5bc;border-radius:8px;background:#fff;color:var(--ke-ink);margin:8px 0 20px;min-height:46px}input[type=checkbox]{display:inline-block;width:auto;min-height:20px;vertical-align:middle}label{display:block;font-size:16px;font-weight:600}.panel{background:#fff;border:1px solid var(--ke-line);border-radius:15px;padding:28px;margin:25px 0}.panel p{line-height:1.7}.preserve{white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;font:inherit}pre{overflow:auto}.eyebrow{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--ke-amber)}footer{padding:28px 0;border-top:1px solid var(--ke-line);font-size:14px;color:var(--ke-muted)}summary{cursor:pointer;min-height:44px;display:flex;align-items:center}[role=status]{min-height:25px;color:var(--ke-muted);font-size:16px}.community-menu{display:none}.return-to-guide{display:inline-flex;align-items:center;min-height:44px;padding:10px 16px;border-radius:40px;border:1px solid var(--post-rule);background:var(--post-sky)}
@media(max-width:1100px){header{width:calc(100% - 40px);min-height:70px;flex-wrap:wrap;gap:0;padding:14px 0}.community-desktop-nav{display:none}header .community-menu{display:block;margin-left:auto}header .community-menu>summary{padding:8px 14px;color:var(--ke-amber);font-weight:600}.community-menu nav{display:flex;flex-direction:column;align-items:stretch;gap:0}.community-menu nav a{padding:10px 0;border-bottom:1px solid var(--ke-line)}.panel{padding:20px}main{padding-top:26px}button{margin-right:6px;font-size:16px}.brand-stamp{max-width:32px}}

.community-desktop-nav{flex:1;white-space:nowrap;gap:clamp(14px,1.7vw,34px)}
.community-desktop-nav>a{min-width:44px;justify-content:center}
.community-desktop-nav>a:first-child,.community-desktop-nav .reader-search{margin-left:auto}
.community-desktop-nav .reader-search{padding:0 18px;gap:10px;border:1px solid currentColor;border-radius:99px}
.community-desktop-nav .reader-action{width:44px;justify-content:center;margin-left:-12px}
@media(max-width:1330px){
  .community-desktop-nav .reader-search{border:0;padding:0;justify-content:center;width:44px}
  .community-desktop-nav .reader-search span{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
}
header summary{color:var(--post-blue);font-weight:700;min-width:44px;justify-content:center;list-style:none}
header summary::-webkit-details-marker{display:none}
header nav a:focus-visible,header summary:focus-visible,header .account-language a:focus-visible{outline:3px solid var(--post-red);outline-offset:2px}
.account-language{position:relative;color:var(--post-blue);flex-shrink:0}
.account-language summary b{display:none}
.account-language summary span{border-bottom:1px solid}
.account-language ul{list-style:none;z-index:3;position:absolute;right:0;top:100%;min-width:210px;max-height:min(70svh,405px);overflow-y:auto;margin:0;padding:8px;border:1px solid var(--post-rule);border-radius:10px;background:var(--post-paper);box-shadow:0 8px 18px #132c5026}
.account-language li :is(span,a){display:flex;align-items:center;padding:6px 12px;min-height:44px;font-size:16px;color:var(--post-blue);text-decoration:none}
.account-language li span{font-weight:700;background:var(--post-sky)}
.account-language li a:hover{text-decoration:underline}
@media(max-width:1100px){
  header{gap:0}
  header .account-language{margin-left:auto}
  header .account-language+.community-menu{margin-left:0}
  header .community-menu>summary{padding:6px;color:var(--post-blue);margin-left:auto;max-width:44px}
  .community-menu nav{position:absolute;inset:100% 0 auto;z-index:2;background:var(--post-paper);box-shadow:0 8px 18px #132c5026;padding:6px 16px;max-height:75svh;overflow-y:auto}
}
@media(max-width:620px){
  header{width:calc(100% - 24px);padding:8px 0;min-height:64px}
  .account-language summary span{display:none}
  .account-language summary b{display:block;border-bottom:1px solid;font-size:14px}
}
`;
