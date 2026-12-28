(() => {
  const test=window.__tideProbe={audio:new Set(),errors:[]};
  addEventListener('error',e=>{
    const el=e.target;
    if(e.message) test.errors.push(e.message+' @'+e.filename+':'+e.lineno);
    else if(el && ['IMG','SCRIPT','LINK','AUDIO'].includes(el.tagName))
      test.errors.push(el.tagName+' failed: '+(el.src||el.href));
  },true);
  addEventListener('unhandledrejection', e=>test.errors.push(String(e.reason)));
  const oldPlay=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){
    test.audio.add(this);
    return oldPlay.apply(this,args);
  };
})();
