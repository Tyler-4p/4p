/* 4P Roofing analytics. No form field values are sent to GA. */
(function () {
  'use strict';
  var id = 'G-1VDXN8VX2H';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(script);
  var cleanUrl = new URL(location.origin + location.pathname);
  var params = new URLSearchParams(location.search);
  ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','gbraid','wbraid'].forEach(function (key) {
    var value = params.get(key);
    if (value && /^[a-zA-Z0-9_. -]{1,100}$/.test(value)) cleanUrl.searchParams.set(key,value);
  });
  var ref = '';
  try { var r = new URL(document.referrer); ref = r.origin === location.origin ? r.origin+r.pathname : r.origin; } catch (_) {}
  gtag('js',new Date());
  gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:cleanUrl.href,page_referrer:ref});
  var key = '4p_pending_inspection_v1';
  function track(name,params) { window.gtag('event',name,params || {}); }
  if(location.pathname === '/thanks.html') {
    try {
      var pending=JSON.parse(sessionStorage.getItem(key)||'null');
      sessionStorage.removeItem(key);
      if(pending && Date.now()-pending.time>=0 && Date.now()-pending.time<30*60*1000) track('generate_lead',{method:'inspection_form',form_page:pending.path});
    } catch (_) {}
  }
  document.addEventListener('DOMContentLoaded',function () {
    if(document.getElementById('inspection-form')) document.querySelectorAll('a[href="/#inspection-form"],a[href="index.html#inspection-form"]').forEach(function(a){a.setAttribute('href','#inspection-form');});
  });
  document.addEventListener('click',function(event){
    var a=event.target.closest && event.target.closest('a[href]');
    if(!a)return;
    var href=a.getAttribute('href')||'';
    var placement=a.closest('.mobile-lead-bar')?'sticky_mobile':a.closest('header')?'header':a.closest('footer')?'footer':'page';
    if(/^tel:/i.test(href))track('phone_click',{placement:placement});
    else if(href.indexOf('#inspection-form')!==-1)track('inspection_click',{placement:placement});
  });
  document.addEventListener('submit',function(event){
    if(event.defaultPrevented||event.target.id!=='inspectionForm'||!event.target.checkValidity())return;
    try{sessionStorage.setItem(key,JSON.stringify({time:Date.now(),path:location.pathname}));}catch(_){}
    track('inspection_form_submit',{method:'inspection_form'});
  });
})();
