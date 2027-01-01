/* 4P Roofing analytics v2. Web3Forms receives form fields; GA never receives them. */
(function () {
  'use strict';
  if (window.__4pTrackingV2) return;
  window.__4pTrackingV2 = true;
  var id = 'G-1VDXN8VX2H';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var tagUrl = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  if (!document.querySelector('script[src="' + tagUrl + '"]')) {
    var script = document.createElement('script');
    script.async = true;
    script.src = tagUrl;
    document.head.appendChild(script);
  }
  var cleanUrl = new URL(location.origin + location.pathname);
  var params = new URLSearchParams(location.search);
  ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','gbraid','wbraid'].forEach(function (key) {
    var value = params.get(key);
    if (value && /^[a-zA-Z0-9_. -]{1,100}$/.test(value)) cleanUrl.searchParams.set(key,value);
  });
  var ref = '';
  try { var r = new URL(document.referrer); ref = r.origin === location.origin ? r.origin+r.pathname : r.origin; } catch (_) {}
  function ga() { try { window.gtag.apply(window, arguments); } catch (_) {} }
  ga('js',new Date());
  ga('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,page_location:cleanUrl.href,page_referrer:ref});
  function track(name,fields) { ga('event',name,fields || {}); }
  // Discard legacy pending state: a thank-you page visit alone is not a confirmed lead.
  try { sessionStorage.removeItem('4p_pending_inspection_v1'); } catch (_) {}

  function normalizeLinks() {
    if(document.getElementById('inspection-form')) document.querySelectorAll('a[href="/#inspection-form"],a[href="index.html#inspection-form"]').forEach(function(a){a.setAttribute('href','#inspection-form');});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',normalizeLinks);
  else normalizeLinks();

  var lastInspectionClick = null;
  function placementOf(a) {
    return a.closest('.mobile-lead-bar')?'sticky_mobile':
      a.closest('header')?'header':a.closest('footer')?'footer':
      a.id==='parkerCta'?'mascot':a.closest('.page-hero, .hero')?'hero':'page';
  }
  document.addEventListener('click',function(event){
    var a=event.target.closest && event.target.closest('a[href]');
    if(!a)return;
    var href=a.getAttribute('href')||'';
    var placement=placementOf(a);
    if(/^tel:/i.test(href))track('phone_click',{placement:placement,source_page:location.pathname});
    else if(href.indexOf('#inspection-form')!==-1) {
      lastInspectionClick={placement:placement,time:Date.now()};
      track('inspection_click',{placement:placement,source_page:location.pathname});
    }
  });

  var active = null;
  function release(state) {
    if (state.button) {
      state.button.disabled = state.wasDisabled;
      state.button.textContent = state.buttonText;
    }
    state.form.removeAttribute('aria-busy');
    if (active === state) active = null;
  }
  function reportFailure(state,reason) {
    track('inspection_form_error',{method:'inspection_form',form_page:state.page,placement:state.placement,error_type:reason});
    release(state);
    // Do not automatically resubmit: a lost response could mean the request was accepted.
    window.alert('We could not confirm your inspection request. Your information is still here. Please call (817) 713-1407 to confirm or try again if you know it was not received.');
  }
  function confirmLead(state,redirectUrl) {
    state.success = true;
    var redirected = false;
    var timeout;
    function redirect() {
      if (redirected) return;
      redirected = true;
      clearTimeout(timeout);
      location.assign(redirectUrl);
    }
    // Give GA a brief opportunity to queue the event, without making form success depend on GA.
    timeout = setTimeout(redirect,1200);
    track('generate_lead',{
      method:'inspection_form',form_page:state.page,placement:state.placement,
      event_callback:redirect,event_timeout:1000
    });
  }

  document.addEventListener('submit',function(event){
    var form = event.target;
    if(event.defaultPrevented || !form || form.id!=='inspectionForm' || !form.checkValidity()) return;
    if (active) { event.preventDefault(); return; }
    // Native Web3Forms submission remains available if modern fetch/FormData is unavailable.
    if (typeof window.fetch !== 'function' || typeof window.FormData !== 'function') return;
    var endpoint;
    try { endpoint = new URL(form.getAttribute('action'),location.href); } catch (_) { return; }
    if (endpoint.href !== 'https://api.web3forms.com/submit') return;
    event.preventDefault();
    var data;
    try {
      // The original target-level handler has already validated, synced SMS consent and filled attribution.
      data = new FormData(form);
    } catch (_) {
      window.alert('We could not prepare your inspection request. Please call (817) 713-1407 or try again.');
      return;
    }
    var redirectUrl = new URL('/thanks.html',location.origin).href;
    // Web3Forms JSON mode should not receive a redirect parameter; we redirect only on success.
    data.delete('redirect');
    var payload = Object.create(null);
    data.forEach(function(value,key){ payload[key]=value; });
    var button = form.querySelector('button[type="submit"],input[type="submit"]');
    var state = {form:form,button:button,wasDisabled:button && button.disabled,buttonText:button && button.textContent,
      page:location.pathname,placement:lastInspectionClick && Date.now()-lastInspectionClick.time<30*60*1000?lastInspectionClick.placement:'direct_form',success:false};
    active = state;
    if (button) { button.disabled=true; button.textContent='Sending...'; }
    form.setAttribute('aria-busy','true');
    track('inspection_form_submit',{method:'inspection_form',form_page:state.page,placement:state.placement});
    var controller = typeof AbortController==='function'?new AbortController():null;
    var timer;
    var opts = {method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)};
    if(controller) opts.signal=controller.signal;
    // An eventual response after timeout must not generate a second event or redirect.
    var request = Promise.resolve().then(function(){return window.fetch(endpoint.href,opts);}).then(function(response){
      return response.json().then(function(json){return {status:response.status,json:json};});
    });
    var deadline = new Promise(function(_,reject){
      timer=setTimeout(function(){if(controller) controller.abort();reject(new Error('timeout'));},20000);
    });
    Promise.race([request,deadline]).then(function(result){
      clearTimeout(timer);
      if(result.status===200 && result.json && result.json.success===true) confirmLead(state,redirectUrl);
      else reportFailure(state,'rejected');
    },function(){
      clearTimeout(timer);
      reportFailure(state,'unconfirmed');
    });
  });
  // Returning via the browser's back/forward cache must not replay a successful request.
  window.addEventListener('pageshow',function(event){
    if (event.persisted && active && active.success) {
      var state=active;
      state.form.reset();
      release(state);
      lastInspectionClick=null;
    }
  });
})();
