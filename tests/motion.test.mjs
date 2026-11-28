import test from 'node:test';
import assert from 'node:assert/strict';
import {clamp,sceneOffset,scrollProgress} from '../src/motion.mjs';
test('clamp limits both ends',()=>{assert.equal(clamp(-1,0,1),0);assert.equal(clamp(2,0,1),1);});
test('scroll progress stays normalized',()=>{assert.equal(scrollProgress(400,1600,800),.5);assert.equal(scrollProgress(9999,1600,800),1);assert.equal(scrollProgress(0,600,800),0);});
test('parallax is centered and bounded',()=>{assert.equal(sceneOffset(0,800,800,.4),0);assert.equal(sceneOffset(-1000,800,800,.5),160);assert.equal(sceneOffset(1000,800,800,.5),-160);});
