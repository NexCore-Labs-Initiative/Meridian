const assert=require('node:assert/strict')
const match=require('../assets/location')
const zone={verified:true,node:'west',latitude:0,longitude:0,radius:15}
const fix={latitude:0,longitude:0,accuracy:4}
assert.equal(match(fix,[zone]),'west')
assert.equal(match({...fix,accuracy:35},[zone]),null)
assert.equal(match({...fix,latitude:.00012},[zone]),null)
assert.equal(match(fix,[zone,{...zone,node:'south'}]),null)
assert.equal(match(fix,[]),null)
