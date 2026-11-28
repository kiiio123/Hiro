export function clamp(value,min,max){return Math.min(max,Math.max(min,value));}
export function sceneOffset(top,height,viewport,depth){const center=top+height/2-viewport/2;return clamp(-center*depth,-160,160);}
export function scrollProgress(scrollY,scrollHeight,viewport){return clamp(scrollY/Math.max(1,scrollHeight-viewport),0,1);}
