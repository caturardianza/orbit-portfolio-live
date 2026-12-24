(async()=>{
const hero=document.getElementById('portrait-figure');
if(!hero)return;
const fallback=()=>hero.onclick=()=>hero.setAttribute('aria-pressed',String(hero.getAttribute('aria-pressed')!=='true'));
fallback();
try{
const [face,armor]=hero.querySelectorAll('img')
await Promise.all([face.decode(),armor.decode()])
if(!face.naturalWidth||!armor.naturalWidth)return;
const N=960
function layer(n=N){
 const el=document.createElement('canvas')
 el.width=el.height=n
 return el.getContext('2d')
}
const out=layer(),mask=layer(),topLayer=layer(),brush=layer(480),base=layer(),sam=layer()
base.drawImage(face,0,0,N,N)
sam.drawImage(armor,-.079*N,-.158*N,1.158*N,1.158*N)
hero.append(out.canvas)
hero.classList.add('is-ready')
// A dense ink center with irregular parallel bristles and broken dry tips.
brush.translate(240,240)
brush.rotate(-.58)
let seed=43
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let y=-173;y<=173;y+=3.5){
 const span=Math.sqrt(1-(y/174)**2)
 const left=-(130+rand()*80)*span,right=(128+rand()*86)*span
 brush.globalAlpha=Math.abs(y)<126?1:.32+rand()*.64
 brush.lineWidth=Math.abs(y)<126?5:1+rand()*3
 brush.beginPath()
 brush.moveTo(left,y)
 brush.quadraticCurveTo(0,y-12,right,y)
 brush.stroke()
 for(let i=0;i<4;i++)brush.fillRect((i%2?left:right)+rand()*28-14,y,rand()*16,.9)
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let trail=[],point=null,locked=false,frame=0,amount=0,last=0,down=null,dragged=false
function stamp(p,scale,alpha){
 mask.globalAlpha=alpha
 const r=240*scale
 mask.drawImage(brush.canvas,p.x-r,p.y-r,r*2,r*2)
}
function render(t){
 frame=0
 const dt=Math.min(50,t-last||16);last=t
 const goal=locked?1:0
 amount=reduced.matches?goal:amount+Math.sign(goal-amount)*Math.min(Math.abs(goal-amount),dt/380)
 mask.clearRect(0,0,N,N)
 trail=trail.filter(p=>t-p.t<1050)
 for(const p of trail){
  const a=Math.min(1,(1050-t+p.t)/730)
  stamp(p,.45+.55*a,a*a)
 }
 if(point)stamp(point,1.08,1)
 if(amount===1){mask.globalAlpha=1;mask.fillRect(0,0,N,N)}else if(amount)stamp(origin,amount*12,1)
 out.clearRect(0,0,N,N)
 out.globalCompositeOperation='source-over'
 out.drawImage(base.canvas,0,0)
 out.globalCompositeOperation='destination-out'
 out.drawImage(mask.canvas,0,0)
 topLayer.globalCompositeOperation='copy'
 topLayer.drawImage(sam.canvas,0,0)
 topLayer.globalCompositeOperation='destination-in'
 topLayer.drawImage(mask.canvas,0,0)
 out.globalCompositeOperation='lighter'
 out.drawImage(topLayer.canvas,0,0)
 if(trail.length||amount!==goal)wake()
}
let origin={x:480,y:480}
function wake(){if(!frame)frame=requestAnimationFrame(render)}
function paint(e){
 const b=hero.getBoundingClientRect(),x=(e.clientX-b.left)*N/b.width,y=(e.clientY-b.top)*N/b.height
 if(down&&Math.hypot(x-down.x,y-down.y)>14)dragged=true
 if(point&&!reduced.matches){
  const n=Math.ceil(Math.hypot(x-point.x,y-point.y)/30)
  for(let i=0;i<n;i++)trail.push({x:point.x+(x-point.x)*i/n,y:point.y+(y-point.y)*i/n,t:performance.now()})
  trail=trail.slice(-75)
 }
 point={x,y};wake()
}
function leave(){
 if(point&&!reduced.matches)trail.push({...point,t:performance.now()-180})
 point=null;down=null;wake()
}
hero.onpointermove=e=>{if(e.pointerType==='mouse'&&!reduced.matches)paint(e)}
hero.onpointerenter=e=>{if(e.pointerType==='mouse'&&!reduced.matches)paint(e)}
hero.onpointerdown=e=>{if(e.pointerType==='mouse'&&!reduced.matches)paint(e);down=point;dragged=false}
hero.onpointerup=e=>{down=null;if(e.pointerType!=='mouse')leave()}
hero.onpointercancel=hero.onpointerleave=leave
hero.onclick=e=>{
 if(e.detail&&dragged)return
 if(!locked)origin=point||{x:480,y:480}
 locked=!locked
 hero.setAttribute('aria-pressed',locked)
 if(!locked){point=null;trail=[]}
 wake()
}
render(performance.now())
}catch(error){hero.classList.remove('is-ready');hero.querySelector('canvas')?.remove();fallback()}
})()
