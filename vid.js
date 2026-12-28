/* Lightweight video facade: nothing from YouTube loads until the play button is pressed. */
document.addEventListener('click',function(e){
  var b=e.target.closest('.vid-facade');
  if(!b)return;
  var id=b.getAttribute('data-vid');
  var f=document.createElement('iframe');
  f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
  f.title=b.getAttribute('data-title')||'Video';
  f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  f.setAttribute('allowfullscreen','');
  f.loading='lazy';
  b.replaceWith(f);
});
