// Sends enquiries to /api/contact. A placeholder action still falls back to mailto:.
document.querySelectorAll('form.mv-form').forEach(function(f){
  var st=f.querySelector('.mv-status'),btn=f.querySelector('button[type=submit]');
  var sent=new URLSearchParams(location.search).get('sent');
  if(st){
    if(sent==='1')st.textContent='Thanks, we\'ve got it. A specialist will be in touch within one working day.';
    else if(sent==='0')st.textContent='Sorry, that didn\'t send. Please email hello@wearemoven.com.';
  }
  f.addEventListener('submit',function(e){
    e.preventDefault();
    if(f._gotcha&&f._gotcha.value)return;
    var data=new FormData(f);
    if(f.action.indexOf('FORM%20HANDLER')>-1||f.getAttribute('action').indexOf('[')===0){
      var lines=[];data.forEach(function(v,k){if(k.charAt(0)!=='_')lines.push(k.replace(/-/g,' ')+': '+v)});
      location.href='mailto:hello@wearemoven.com?subject='+encodeURIComponent('Website enquiry')+'&body='+encodeURIComponent(lines.join('\n'));
      return;
    }
    btn.disabled=true;st.textContent='Sending…';
    fetch(f.action,{method:'POST',body:data,headers:{'Accept':'application/json'}}).then(function(r){
      if(!r.ok)throw 0;f.reset();st.textContent='Thanks, we\'ve got it. A specialist will be in touch within one working day.';
    }).catch(function(){st.textContent='Sorry, that didn\'t send. Please email hello@wearemoven.com.'}).finally(function(){btn.disabled=false});
  });
});
