import {sceneOffset,scrollProgress} from './motion.mjs';
import {initParticles} from './particles.js';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const sections=[...document.querySelectorAll('[data-chapter]')];
const layers=[...document.querySelectorAll('[data-depth]')].map(element=>({element,scene:element.closest('.scene'),depth:Number(element.dataset.depth)}));
const links=[...document.querySelectorAll('nav a')];
const progress=document.querySelector('.progress');
const number=document.querySelector('#chapter-number');
const menu=document.querySelector('.menu'),nav=document.querySelector('#navigation');
let scheduled=false,active='';
function update(){
 scheduled=false;const viewport=window.innerHeight;
 progress.style.transform='scaleX('+scrollProgress(window.scrollY,document.documentElement.scrollHeight,viewport)+')';
 const bounds=new Map(sections.map(section=>[section,section.getBoundingClientRect()]));
 for(const {element,scene,depth} of layers){const rect=bounds.get(scene);if(!rect)continue;if(reducedMotion.matches){element.style.setProperty('--shift','0px');continue;}if(rect.bottom<-180||rect.top>viewport+180)continue;element.style.setProperty('--shift',sceneOffset(rect.top,rect.height,viewport,depth).toFixed(2)+'px');}
 let current=sections[0];for(const section of sections){if(bounds.get(section).top<=viewport*.5)current=section;}
 if(current.id!==active){active=current.id;number.textContent=current.dataset.chapter;for(const link of links){const selected=link.hash==='#'+active;link.classList.toggle('active',selected);if(selected)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});reducedMotion.addEventListener('change',schedule);
function closeMenu(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}
menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
links.forEach(link=>link.addEventListener('click',closeMenu));document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
if('IntersectionObserver' in window){document.documentElement.classList.add('js');const reveal=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('visible');reveal.unobserve(entry.target);}}},{threshold:.08});document.querySelectorAll('.reveal').forEach(element=>reveal.observe(element));initParticles(document.querySelector('#particles'),reducedMotion);}
update();
