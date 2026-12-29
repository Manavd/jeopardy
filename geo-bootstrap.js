addEventListener('load',function(){
  setTimeout(function(){
    var el=document.getElementById('app');
    if(el&&!el.firstElementChild){
      el.innerHTML='<div class="phone" style="justify-content:center"><h1>Could not load Pinpoint</h1><p>Check your connection and refresh the page to try again.</p><p><a href="index.html">All games</a></p></div>';
    }
  },800);
});
