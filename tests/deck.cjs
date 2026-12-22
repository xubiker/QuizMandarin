// Run from the project root with node tests/deck.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync('src/deck.js','utf8'),context);
const example = {
  version:'4fb668fa', levels:[{bonus:1},{bonus:2}],
  groups:[{l:0,k:0,ids:['x','y','z']},{l:1,k:0,ids:['a','b']},{l:1,k:1,ids:[]}],
};
for(let n=2;n<=100;n++) {
  const result=context.deal(example,n);
  assert.equal(JSON.stringify(result), JSON.stringify(context.deal(example,n)));
  result.forEach((g,i)=>{
    assert.deepEqual(Array.from(g.ids).sort(),example.groups[i].ids);
    assert.equal(new Set(g.bonus).size,g.bonus.length);
    for (const pos of g.bonus) assert(g.ids[pos]);
  });
  assert.equal(result[0].bonus.length,1);
  assert.equal(result[1].bonus.length,2);
}
