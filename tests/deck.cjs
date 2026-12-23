// Run from the project root with node tests/deck.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync('src/deck.js','utf8'),context);
const example = {
  version:'4fb668fa', bonusChance:0.05, levels:[{bonus:1,questions:3},{bonus:2,questions:2}],
  groups:[{l:0,k:0,ids:['x','y','z']},{l:1,k:0,ids:['a','b']},{l:1,k:1,ids:[]}],
};
for(let n=2;n<=100;n++) {
  const result=context.deal(example,n);
  assert.equal(JSON.stringify(result), JSON.stringify(context.deal(example,n)));
  result.forEach((g,i)=>{
    assert.deepEqual(Array.from(g.ids).sort(),example.groups[i].ids);
    assert.equal(g.bonus, undefined);
  });
}


for (const [seconds, text, stage] of [
  [75, '1:15', ''], [16, '0:16', ''], [15, '0:15', 'warning'],
  [6, '0:06', 'warning'], [5, '0:05', 'ending'], [0, 'Время вышло', 'ending']
]) {
  assert.equal(context.clockText(seconds), text);
  assert.equal(context.timerStage(seconds), stage);
}
assert.equal(context.timerStage(null), '');

// Codes identify the selected position, independent of the shuffled card ID.
const bank = {numbers:[1,2], levels:[{},{}]};
assert.equal(context.ticketCode(bank, {k:1,l:1,ids:['b','a']}, 0), '2.2.1');
assert.equal(context.ticketCode({...bank,flat:true,levels:[{}]}, {k:0,l:0}, 4), '1.1.5');

const game = {groups:[{l:0},{l:1},{l:0}],used:[],bonuses:[]};
assert.equal(context.levelChance(example,game,0),0.05);
game.used.push('2:0','0:1');
assert.equal(context.levelChance(example,game,0),0.05); // Even on the last question.
game.bonuses.push('2:0');
assert.equal(context.levelChance(example,game,0),0);
assert.equal(context.levelChance(example,game,1),0.05);
game.bonuses.push('1:0');
assert.equal(context.levelChance(example,game,1),0.05);
game.bonuses.push('1:1');
assert.equal(context.levelChance(example,game,1),0);
game.bonuses.pop();
assert.equal(context.levelChance({...example,bonusChance:0.12},game,1),0.12);
assert.equal(context.levelChance({...example,bonusChance:0},game,1),0);
assert.equal(context.levelChance({...example,bonusChance:1},game,1),1);
