export function initParticles(canvas,motionQuery){
 if(!canvas)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 let width=0,height=0,points=[],frame=0,last=0,visible=true;
 function resize(){const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);points=Array.from({length:Math.min(85,Math.max(25,Math.round(width/14)))},()=>({x:Math.random()*width,y:Math.random()*height,r:Math.random()*1.5+.4,s:Math.random()*9+4,phase:Math.random()*Math.PI*2}));}
 function draw(time=0){frame=0;const dt=Math.min((time-last)/1000||0,.04);last=time;ctx.clearRect(0,0,width,height);for(const p of points){if(!motionQuery.matches){p.y-=p.s*dt;p.x+=Math.sin(time*.0005+p.phase)*dt*3;if(p.y<0){p.y=height;p.x=Math.random()*width;}}ctx.beginPath();ctx.fillStyle='rgba(229,204,151,'+(.22+(Math.sin(time*.001+p.phase)+1)*.22)+')';ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}if(visible&&!document.hidden&&!motionQuery.matches)frame=requestAnimationFrame(draw);}
 function refresh(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;if(visible&&!document.hidden)draw(performance.now());}
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh();});
 observer.observe(canvas);window.addEventListener('resize',()=>{resize();refresh();},{passive:true});document.addEventListener('visibilitychange',refresh);motionQuery.addEventListener('change',refresh);resize();refresh();
}
