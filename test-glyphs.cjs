// Test the exact inline functions used by both editable and offline play.
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = readFileSync(process.argv[2] || path.join(__dirname,'../index.html'),'utf8');
const core = source.slice(source.indexOf('    const LOTUS_BITS'),source.indexOf('    // Animated Spirit Fish'));
function setup(){
 const writes = [], log = [];
 const story = {lotusMarks:0, coins:3, talismans:2, echoStep:0};
 const sandbox={story, currentScene:'street', spiritMode:false, fpActive:false, fpMode:null,
   isTransitioning:false, worldMapOpen:false, playerDead:false, activeRpgPanel:null, dialogueOpen:false, devPreview:false,
   sound:{tone(...a){log.push(a)}},showToast(){},L:(a)=>a,
   saveGameState(){if(!sandbox.devPreview)writes.push({...story})},
 };
 const g=runInNewContext(core+';({lotusRead,lotusFound,lotusObserve,lotusCanSolve,lotusSolve,lotusSolved})',sandbox);
 return {story,g,sandbox,writes,log};
}
const visit=(x,id)=>{
 x.sandbox.currentScene=id==='pier'?'pier':'graveyard';
 x.sandbox.spiritMode=true;
 return x.g.lotusObserve(id);
};
const ready=x=>Object.assign(x.sandbox,{currentScene:'inner_courtyard',fpActive:true,fpMode:'incense'});
test('only valid flag combinations load, including old saves',()=>{
 const {g}=setup();
 for(const n of [0,1,2,3,7]) assert.equal(g.lotusRead(n),n);
 for(const n of [undefined,4,5,6,8,9,7.5,'7',{},null,-1]) assert.equal(g.lotusRead(n),0);
});
test('pier reflection requires the correct scene and Spirit Vision',()=>{
 const x=setup();
 assert.equal(x.g.lotusObserve('pier'),false);
 x.sandbox.currentScene='pier';
 assert.equal(x.g.lotusObserve('pier'),false);
 x.sandbox.spiritMode=true;
 x.sandbox.worldMapOpen=true;
 assert.equal(x.g.lotusObserve('pier'),false);
 x.sandbox.worldMapOpen=false;
 x.sandbox.isTransitioning=true;
 assert.equal(x.g.lotusObserve('pier'),false);
 x.sandbox.isTransitioning=false;
 assert.equal(x.g.lotusObserve('pier'),true);
 assert(x.g.lotusFound('pier'));
 assert(!x.g.lotusFound('stone'));
 assert.equal(x.g.lotusObserve('pier'),false);
 assert.equal(x.writes.length,1);
});
test('ordering is reversible, but two clues plus exact glyphs are needed to open gate',()=>{
 const x=setup();
 assert(visit(x,'stone'));
 ready(x);
 assert(!x.g.lotusSolve([0,1,2]));
 assert(x.g.lotusFound('stone') && !x.g.lotusFound('pier'));
 Object.assign(x.sandbox,{fpActive:false,fpMode:null});
 assert(visit(x,'pier') && x.g.lotusCanSolve());
 assert(!x.g.lotusSolve([0,1,2])); // wrong scene
 ready(x);
 for(const bad of [[1,0,2],[0,1,2,0],[0,,2],['0',1,2],[],null]) assert(!x.g.lotusSolve(bad));
 assert.equal(x.story.lotusMarks,3);
 assert(x.g.lotusSolve([0,1,2]));
 assert(x.g.lotusSolved());
 assert(!x.g.lotusSolve([0,1,2]));
 assert.deepEqual(x.story,{lotusMarks:7,coins:3,talismans:2,echoStep:0});
 assert.equal(x.writes.length,3);
});
test('all six permutations: the selected pattern is unique',()=>{
 for(const pair of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  const x=setup(); visit(x,'pier'); visit(x,'stone'); ready(x);
  assert.equal(x.g.lotusSolve(pair),pair.join()==='0,1,2');
 }
});
